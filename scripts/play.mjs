// 만든 페이지를 창 없는 크롬에서 실제로 눌러 본다. 하나라도 다르면 1로 끝난다.
//   CHROME=<크롬 위치> node scripts/play.mjs <페이지 폴더>
import path from 'node:path';
import { openChrome } from './chrome.mjs';
import { serve } from './serve.mjs';

const site = await serve(path.resolve(process.argv[2] ?? 'dist'));
const c = await openChrome();
let bad = 0;
const check = (name, ok, got) => { if (!ok) bad += 1; console.log(ok ? '맞음' : '다름', name, ok ? '' : JSON.stringify(got)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// 쪽이 바뀌는 사이에는 문서가 없거나 읽기가 끊길 수 있으므로 다시 묻는다
const ready = async (p = '') => { for (let i = 0; i < 100 && !(await c.evaluate(`location.pathname.endsWith(${JSON.stringify(p)}) && (document.documentElement?.dataset.ready ?? '')`).catch(() => '')); i += 1) await sleep(50); };
const go = async (p = '') => { await c.goto('about:blank'); await c.goto(site.url + p); await ready(); };
const text = (s) => c.evaluate(`document.querySelector(${JSON.stringify(s)})?.textContent ?? ''`);
const count = (s) => c.evaluate(`document.querySelectorAll(${JSON.stringify(s)}).length`);
const cut = '#pet path[stroke-dasharray="5 6"]';
// 화면에 보이는 자리의 한가운데를 실제 마우스로 누른다
async function tap(s) {
  const p = await c.evaluate(`(() => { const e = document.querySelector(${JSON.stringify(s)}); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = (e.querySelector('text') ?? e).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
  if (!p) throw new Error(`누를 것이 없습니다: ${s}`);
  for (const type of ['mousePressed', 'mouseReleased']) await c.send('Input.dispatchMouseEvent', { type, x: p[0], y: p[1], button: 'left', clickCount: 1 });
  await sleep(60);
}
const fill = async (s, v) => { await tap(s); await c.send('Input.insertText', { text: v }); await sleep(60); };

try {
  await go();
  // 누를 말은 그날 자료에서 고른다. 새 주에 어떤 말이 빠져도 검사가 멈추지 않는다
  const all = await c.evaluate(`fetch('breeds.json').then((r) => r.json()).then((d) => d.breeds.map((b) => ({ id: b.id, answers: b.answers, traits: b.traits.map((t) => ({ id: t.id, say: t.say, quotes: t.quotes.length, counted: t.counted })), worry: b.worry.map((t) => ({ id: t.id, ask: t.ask, how: t.how, yn: t.yn })) })))`);
  const ids = all.map((b) => b.id);
  const P = all.find((b) => b.id === 'poodle');
  const one = P.traits.find((t) => t.quotes > 1);
  const two = P.traits.filter((t) => t !== one).at(-1);
  const w = [...P.worry].sort((x, y) => Boolean(y.yn) - Boolean(x.yn)).slice(0, 3);
  // 폭마다 모든 품종: 가로 넘침, 글자 크기, 단추 크기
  for (const wide of [320, 360, 390, 768, 1280]) {
    const wrong = [];
    await c.size(wide, wide < 700 ? 664 : 900, 1, wide < 700);
    for (const id of ids) {
      await go(`${id}/`);
      const r = await c.evaluate(`(() => { const o = []; if (document.documentElement.scrollWidth > innerWidth) o.push('넘침 ' + document.documentElement.scrollWidth); for (const e of document.querySelectorAll('main p,main h1,main h2,main a,main button,#more p,#more a,#more h3')) { const f = parseFloat(getComputedStyle(e).fontSize); if (f < 14) o.push(e.textContent.slice(0, 12) + ' ' + f); } for (const e of document.querySelectorAll('button:not(.more)')) if (e.offsetParent && e.getBoundingClientRect().height < 48) o.push('단추 ' + e.textContent); for (const t of document.querySelectorAll('#pet text')) { const q = t.getBoundingClientRect(); if (q.left < 0 || q.right > innerWidth) o.push('잘림 ' + t.textContent); } return o; })()`);
      if (r.length) wrong.push([id, ...r.slice(0, 3)]);
    }
    check(`폭 ${wide}에서 ${ids.length}품종 모두 넘침, 잘림, 작은 글자, 작은 단추 없음`, !wrong.length, wrong);
  }
  await go();
  const asks = await c.evaluate(`[...document.querySelectorAll('.asks a')].map((e) => new URL(e.href).pathname.slice(1))`);
  const off = [];
  for (const wide of [320, 390, 768, 1280]) {
    await c.size(wide, 800, 1, wide < 700);
    for (const p of asks) { await c.goto(site.url + p); const r = await c.evaluate(`(() => { const o = []; if (document.documentElement.scrollWidth > innerWidth) o.push('넘침'); if (!document.querySelectorAll('.pets svg').length) o.push('그림 없음'); if ([...document.querySelectorAll('.pets text')].some((t) => { const q = t.getBoundingClientRect(); return q.left < 0 || q.right > innerWidth; })) o.push('잘림'); return o; })()`); if (r.length) off.push([wide, p, ...r]); }
  }
  check(`질문 페이지 ${asks.length}장에 그림이 있고 넘침 없음`, asks.length > 0 && !off.length, off);
  await c.size(390, 664, 1, true);
  await go();
  const fold = await c.evaluate(`[document.querySelector('blockquote').getBoundingClientRect().top, document.querySelector('[data-mark=no]').getBoundingClientRect().top, document.querySelector('[data-mark=no]').getBoundingClientRect().bottom, innerHeight]`);
  check('전화 첫 화면에 깎기 단추가 다 보임', fold[2] <= fold[3], fold);
  // 배포하는 컴퓨터(CI)는 글꼴이 달라 한 줄 밀릴 수 있으므로 멈추지 않고 알리기만 한다
  const soft = (name, ok, got) => (ok || !process.env.CI ? check(name, ok, got) : console.log('주의', name, JSON.stringify(got)));
  soft(`전화 첫 화면에 AI 이름과 문장 한 줄이 단추 위로 보임(${Math.round(fold[1] - fold[0])}픽셀, 한 줄 26픽셀)`, fold[0] + 27 <= fold[1], fold);
  // 노트북과 PC에서는 그림과 깎기 단추가 나란히 첫 화면에 있어야 한다
  for (const [x, y] of [[1024, 640], [1366, 650], [1920, 950]]) {
    await c.size(x, y, 1, false);
    const low = [];
    for (const id of ids.filter((i) => i !== 'mixed')) { await go(`${id}/`); const end = await c.evaluate(`Math.max(document.querySelector('[data-mark=no]').getBoundingClientRect().bottom, document.querySelector('#pet svg').getBoundingClientRect().bottom)`); if (end > y) low.push([id, Math.round(end)]); }
    check(`PC ${x}x${y}의 첫 화면에 그림과 깎기 단추가 다 보임`, !low.length, low);
  }
  await c.size(390, 844, 1, true);
  await go('poodle/');
  for (const id of await c.evaluate(`[...document.querySelectorAll('#pet [data-t]')].map((e) => e.dataset.t)`)) {
    await tap(`#pet [data-t="${id}"]`);
    const [label, h] = [await c.evaluate(`document.querySelector('#pet [data-t="${id}"]').getAttribute('aria-label')`), await text('#panel h2')];
    check(`뭉치 ${id}를 누르면 그 말이 열림`, label.startsWith(h), [label, h]);
  }
  await tap(`#pet [data-t="${one.id}"]`);
  const q1 = await text('blockquote');
  await tap('[data-more]');
  check('다른 AI의 문장으로 바뀜', (await text('blockquote')) !== q1, q1);
  await tap('[data-mark=no]');
  check('깎으면 점선이 됨', (await count(cut)) === 1);
  check('다음 안 고른 말이 열림', (await text('#panel h2')) !== one.say);
  await sleep(900);
  await tap(`#pet [data-t="${one.id}"]`);
  await tap('[data-mark=no]');
  check('한 번 더 누르면 털이 돌아옴', (await count(cut)) === 0);
  // 문질러서 깎기. 살짝 스치면 다시 붙고, 다 문지르면 깎이고, 떼는 손은 누른 것으로 치지 않는다
  const spot = (id) => c.evaluate(`(() => { const q = document.querySelector('#pet .tuft[data-t="${id}"] path').getBoundingClientRect(); return [q.left, q.top, q.width, q.height]; })()`);
  const mouse = (type, x, y) => c.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: 1, clickCount: 1 });
  const rub = async (id, rows) => { const [x, y, w1, h1] = await spot(id); await mouse('mousePressed', x + w1 * 0.15, y + h1 * 0.2); for (let i = 0; i < rows; i += 1) for (let n = 0; n <= 6; n += 1) await mouse('mouseMoved', x + w1 * (0.15 + 0.7 * (i % 2 ? 1 - n / 6 : n / 6)), y + h1 * (0.2 + 0.12 * i)); await mouse('mouseReleased', x + w1 * 0.5, y + h1 * 0.5); };
  await c.evaluate('scrollTo(0, 0)'); await rub(one.id, 1); await sleep(200);
  check('살짝 스친 털은 다시 붙음', (await count(cut)) === 0 && (await count('#pet mask')) === 0, [await count(cut), await count('#pet mask')]);
  await rub(one.id, 7); await sleep(200);
  check('문지르면 그 말만 깎이고 다음 말이 열림', (await count(cut)) === 1 && (await c.evaluate(`JSON.parse(localStorage.getItem('pet:poodle')).marks`))[one.id] === 'no' && (await text('#panel h2')) !== one.say, [await count(cut), await text('#panel h2')]);
  // 그림의 빈 곳에서 손을 대고 꼬리 털로 밀고 들어가도 깎이고, 빈 곳을 누르기만 하면 아무 일도 없다
  const tail = await c.evaluate(`[...document.querySelectorAll('#pet .tuft')].sort((x, y) => y.getBoundingClientRect().right - x.getBoundingClientRect().right)[0].dataset.t`);
  const before = [await count(cut), await text('#panel h2')];
  const [tx, ty, tw, th] = await spot(tail); const edge = await c.evaluate(`document.querySelector('#pet svg').getBoundingClientRect().top`);
  await mouse('mousePressed', tx + tw / 2, edge + 6); await mouse('mouseReleased', tx + tw / 2, edge + 6); await sleep(100);
  check('그림의 빈 곳을 누르면 아무 일도 없음', (await count(cut)) === before[0] && (await text('#panel h2')) === before[1]);
  await mouse('mousePressed', tx + tw / 2, edge + 6);
  for (let i = 0; i < 8; i += 1) for (let n = 0; n <= 6; n += 1) await mouse('mouseMoved', tx + tw * (i % 2 ? 1 - n / 6 : n / 6), ty + th * (0.1 + 0.11 * i));
  await mouse('mouseReleased', tx + tw / 2, ty + th / 2); await sleep(200);
  check('털 밖에서 밀고 들어와도 깎임', (await count(cut)) === before[0] + 1 && (await c.evaluate(`JSON.parse(localStorage.getItem('pet:poodle')).marks`))[tail] === 'no', [tail, await count(cut)]);
  await tap(`#pet [data-t="${tail}"]`); await tap('[data-mark=no]');
  // 느린 컴퓨터에서는 움직임이 늦게 끝나므로 치워질 때까지 8초까지 기다린다
  for (let i = 0; i < 80 && (await count('#pet .fell, #pet .tool')); i += 1) await sleep(100);
  check('떨어진 털이 치워짐', (await count('#pet .fell')) === 0 && (await count('#pet .tool')) === 0);
  await tap(`#pet [data-t="${two.id}"]`); await tap('[data-mark=very]'); await sleep(400);
  await go('poodle/');
  check('다시 열어도 고른 말이 남음', (await count(cut)) === 1);
  await tap('[data-finish]');
  await fill('#name', '콩이');
  const title = await text('#title');
  check('이름과 다른 가짓수가 제목에 들어감', title.includes('푸들 콩이 그림') && title.includes('AI 말 1가지를 깎았어'), title);
  await fill('#own', '청소기를 무서워한다'); await tap('[data-own]');
  check('붙인 말이 그림과 목록에 들어감', (await text('#pet')).includes('무서워한다') && (await text('#panel')).includes('주인이 붙였어'), await text('#panel'));
  check('안 고른 말을 목록에 넣지 않음', (await count('.notes li')) === 3, await count('.notes li'));
  await tap('[data-fur=white]');
  check('고른 털색이 그림에 들어감', (await c.evaluate(`document.querySelector('#pet [data-t="${two.id}"] path').getAttribute('fill')`)) === '#c8321f' && (await c.evaluate(`[...document.querySelectorAll('#pet .tuft path')].some((e) => e.getAttribute('fill') === '#fffdf8')`)));
  await c.evaluate(`(() => { window.sent = ''; Object.defineProperty(navigator, 'share', { value: (x) => { window.sent = x.url; window.said = x.text; return Promise.resolve(); }, configurable: true }); Object.defineProperty(navigator, 'clipboard', { value: { writeText: (x) => { window.sent = x.match(/https?:\\S+/)[0]; window.said = x; return Promise.resolve(); } }, configurable: true }); HTMLAnchorElement.prototype.click = function () { window.png = this.href.length; }; })()`);
  await tap('[data-send]');
  const sent = await c.evaluate('window.sent');
  check('보내는 주소에 고른 것이 실림', sent.includes('/poodle/#m=') && sent.includes('n=') && sent.includes('c=white'), sent);
  await tap('[data-png]'); await sleep(900);
  check('그림이 만들어짐', (await c.evaluate('window.png ?? 0')) > 30000, await c.evaluate('window.png ?? 0'));
  // 받는 사람
  await c.evaluate('localStorage.clear()');
  await go(sent.replace(site.url, ''));
  check('받는 사람 화면에 보낸 이름과 물어볼 것이 보임', (await text('#title')).includes('콩이네') && (await text('#panel')).includes('콩이네 이야기'), [await text('#title'), await text('#panel')]);
  check('받은 답이 하나뿐이면 표로 되풀이하지 않음', (await text('.heard')) === '', await text('.heard'));
  const spy = `(() => { window.sent = ''; Object.defineProperty(navigator, 'share', { value: (x) => { window.sent = x.url; window.said = x.text; return Promise.resolve(); }, configurable: true }); Object.defineProperty(navigator, 'clipboard', { value: { writeText: (x) => { window.sent = x.match(/https?:\\S+/)[0]; window.said = x; return Promise.resolve(); } }, configurable: true }); })()`;
  // 데려오기 전인 사람: 물음을 고르고, 친구가 답하고, 답이 돌아온다
  await go('poodle/');
  await tap('[data-tab=ask]');
  check('묻기 화면에 AI가 거의 말하지 않은 것이 점선으로 보임', (await count(cut)) >= 3, await count(cut));
  for (const t of [w[0], w[1], w[2], w[2]]) await tap(`#pet [data-t="${t.id}"]`);
  check('두 번 누르면 물음에서 빠짐', (await text('[data-askfriend]')).includes('2가지'), await text('[data-askfriend]'));
  await fill('#who', '민지'); await c.evaluate(spy); await tap('[data-askfriend]'); const said = await c.evaluate('window.said');
  const asking = await c.evaluate('window.sent');
  check('친구에게 갈 글에 고른 물음이 들어감', w.slice(0, 2).every((t, i) => said.includes(t.how)), said);
  check('묻는 주소에 물음과 이름이 실림', w.slice(0, 2).every((t) => asking.split('q=')[1].split('&')[0].split('.').includes(t.id)) && asking.includes('w='), asking);
  await go(asking.replace(site.url, ''));
  check('물음을 받은 친구는 누가 왜 묻는지와 물어본 말만 봄', (await text('#title')).includes('민지가 푸들을 데려올지') && (await count('#pet [data-t]')) === 2 && !(await text('#pet')).includes('번 나옴'), [await text('#title'), await text('#pet')]);
  await c.size(390, 664, 1, true); await sleep(200);
  const box = await c.evaluate(`(() => { scrollTo(0, 0); const r = (q) => document.querySelector(q).getBoundingClientRect(), i = r('[data-tell]'), b = r('[data-mark=yes]'); return [Math.round(i.bottom), Math.round(b.top), Math.round(b.bottom), innerHeight]; })()`);
  check('작은 전화에서도 물음을 받은 친구의 적을 칸과 단추가 겹치지 않음', box[0] <= box[1], box);
  soft(`그 칸과 단추가 첫 화면에 다 보임(${box[3] - box[2]}픽셀 남음)`, box[2] <= box[3], box);
  check('관절이나 심장처럼 건강을 묻는 말에는 수의사 안내가 붙음', !w[0].yn || (await text('#panel')).includes('수의사'), [w[0].id, await text('#panel')]);
  await c.size(390, 844, 1, true);
  await fill('[data-tell]', '세 살에 수술 & 회복: 두 달'); await tap('[data-mark=yes]'); await sleep(400); await tap('[data-mark=no]'); await sleep(700); check('병원에 갔는지는 예와 아니오로만 답함', (await count('[data-mark=very]')) === 0 || !w.find((t) => t.yn) || (await text('#panel h2')) !== w[0].ask); await tap('[data-finish]'); check('적은 한 줄이 보내기 전에 다시 보임', await c.evaluate(`document.querySelector('[data-tell]').value.startsWith('세 살')`)); await fill('#name', '몽이');
  await c.evaluate(spy); await tap('[data-send]');
  const reply = await c.evaluate('window.sent');
  await c.evaluate(`localStorage.removeItem('key:poodle')`);
  await go(reply.replace(site.url, ''));
  check('돌아온 답이 AI의 수와 한 표에 모임', (await text('.heard')).includes(w[0].ask) && (await text('.heard')).includes('몽이네: 맞아세 살에 수술 & 회복: 두 달') && (await text('.heard')).includes('몽이네: 아니야') && (await text('#title')).includes('몽이네'), [await text('#title'), await text('.heard')]);
  // 데려온 뒤: 묻던 말에 우리 집 답을 적어, 답해 준 친구에게 그 친구의 답과 나란히 보낸다
  check('답이 온 기기에 데려온 뒤로 가는 길이 있음', (await c.evaluate(`document.querySelector('.ask-friend a.go')?.getAttribute('href') ?? ''`)).includes('home/#b=poodle'), await text('.ask-friend'));
  await tap('.ask-friend a.go'); await ready('/home/');
  check('적는 화면에 묻던 말 둘과 친구의 답이 있음', (await count('#list li')) === 2 && (await text('#list')).includes('몽이네: 맞아') && (await count('[data-send]')) === 0, await text('#list'));
  await tap(`[data-id="${w[0].id}"][data-mark=later]`); await tap(`[data-id="${w[1].id}"][data-mark=no]`); await fill(`[data-tell="${w[1].id}"]`, '아직 <b>한 달</b>'); await fill('#name', '두유');
  check('아직 모르는 말은 점선으로, 아닌 말은 그림에서 빠짐', (await count(cut)) === 1 && (await count('#pet [data-t]')) === 1, [await count(cut), await count('#pet [data-t]')]);
  const homeAt = (await c.evaluate('location.href')).replace(site.url, '');
  await go(homeAt);
  check('다시 열어도 적은 답이 남음', (await text('#title')).includes('두유는') && (await count('[data-mark][aria-pressed=true]')) === 2, await text('#title'));
  await c.evaluate(spy); await tap('[data-send]');
  const came = await c.evaluate('window.sent');
  const keepAll = await c.evaluate('JSON.stringify(localStorage)');
  await c.evaluate('localStorage.clear()'); await go(came.replace(site.url, ''));
  check('답해 준 친구가 열면 자기 답이 먼저, 데려온 개의 답이 그 아래', /네 답: 맞아.*두유: 아직 (몰라|안 갔어)/s.test(await text('#list')) && (await text('#title')).includes('두유') && (await count('#list input')) === 0 && (await count('#list b b')) === 0, [await text('#title'), await text('#list')]);
  check('그 링크를 열어도 기기에 친구 답으로 쌓이지 않음', (await c.evaluate('localStorage.length')) === 0, await c.evaluate('JSON.stringify(localStorage)'));
  await go(`home/#b=poodle&q=${w[0].id}.${w[1].id}&m=${w[1].id}.y&fm=${w[0].id}.y`);
  check('하나만 답하고 보내면 답하지 않은 말은 그림과 목록에 없음', (await count('#pet [data-t]')) === 1 && (await count('#list li')) === 1 && (await count(`#pet [data-t="${w[1].id}"]`)) === 1, await text('#pet'));
  const homeBad = [];
  for (const wide of [320, 390, 768, 1280]) { await c.size(wide, 800, 1, wide < 700); await go(came.replace(site.url, '')); if (await c.evaluate('document.documentElement.scrollWidth > innerWidth')) homeBad.push(['친구', wide]); await c.evaluate(`Object.entries(JSON.parse(${JSON.stringify(keepAll)})).forEach(([k, v]) => localStorage.setItem(k, v))`); await go(homeAt); if (await c.evaluate(`document.documentElement.scrollWidth > innerWidth || [...document.querySelectorAll('#list button,#do button')].some((e) => e.getBoundingClientRect().height < 44)`)) homeBad.push(['적기', wide]); }
  check('데려온 뒤 두 화면이 네 폭에서 넘치지 않고 단추가 작지 않음', !homeBad.length, homeBad);
  await go('home/#b=%3Cimg%3E&q=x&m=y'); check('모르는 값으로 연 데려온 뒤 화면은 안내만 보임', (await text('#do')).includes('나란히 놓는 곳') && (await count('#list li')) === 0, await text('#do'));
  await c.size(390, 844, 1, true);
  await go(`poodle/#m=${one.id}.y_${two.id}.n&n=%EB%B3%B4%EB%A6%AC`);
  await go('poodle/');
  const heardNow = await text('.heard');
  check('두 친구의 답이 한 표에 모임', ['콩이네', '몽이네', '보리네'].every((n) => heardNow.includes(n)), await text('.heard'));
  await go(sent.replace(site.url, ''));
  await tap('[data-mine]');
  check('받은 사람이 자기 것을 새로 시작함', (await count(cut)) === 0 && (await count('[data-mark]')) === 3);
  await c.evaluate(`localStorage.setItem('seen:poodle', JSON.stringify({ to: '2026-10-25', answers: 40, n: { ${one.id}: 1 }, of: { ${one.id}: 40 } }))`);
  // 깎아 둔 말을 새 주의 답이 또 했으면 털이 자라 있고, 다시 깎으면 다시 자란 표시가 사라진다
  await c.evaluate(`localStorage.setItem('pet:poodle', JSON.stringify({ marks: { ${one.id}: 'no' }, own: [], name: '콩이' }))`);
  await go('poodle/'); await sleep(1500);
  check('깎은 털이 새 주에 다시 자라 있음', (await text('#title')).includes('콩이 털이') && (await text('.grown')).includes(`"${one.say}"`) && (await count(cut)) === 0, [await text('#title'), await text('.grown')]);
  await go('poodle/');
  check('다시 깎기 전에는 또 열어도 자라 있음', (await count('.grown')) === 1);
  await tap('[data-mark=no]');
  check('다시 깎으면 그대로 깎인 채로 남음', (await count(cut)) === 1 && (await count('.grown')) === 0 && (await c.evaluate(`localStorage.getItem('grown:poodle')`)) === null);
  await tap('[data-finish]');
  const cal = await c.evaluate(`(async () => { const a = document.querySelector('.next a'); const t = await (await fetch('../next.ics')).text(); const d = t.match(/DATE:(\\d{8})/)[1]; const now = new Date(Date.now() + 324e5).toISOString().slice(0, 10).replaceAll('-', ''); return [d, now, Boolean(a) && a.href === new URL('../next.ics', location.href).href]; })()`);
  check('새 답이 오는 날이 남았을 때만 달력 링크가 보임', cal[2] === (cal[0] >= cal[1]), cal);
  await c.evaluate(`localStorage.removeItem('pet:poodle'); localStorage.setItem('seen:poodle', JSON.stringify({ to: '2026-10-25', answers: 40, n: { ${one.id}: 1 }, of: { ${one.id}: 40 } }))`);
  await go('poodle/');
  check('새 주가 더해지면 지난번과 다른 점이 나옴', (await text('.since')).includes('더해져') && new RegExp(`"${one.say}"라는 말을 새 답 ${(one.counted ?? P.answers) - 40}개 중 \\d+개가`).test(await text('.since')), await text('.since'));
  await go('poodle/');
  check('한 번 본 소식은 다시 나오지 않음', (await count('.since')) === 0);
  await go('mixed/');
  check('믹스견은 AI의 털이 없음', (await count('#pet [data-t]')) === 0);
  await tap('[data-tip]'); await fill('#own', '산책 & "간식"'); await tap('[data-own]');
  check('믹스견에 주인의 말만 붙음', (await count('#pet [data-t]')) === 2, await count('#pet [data-t]'));
  // 친구네 개들과 나란히: 기기 셋을 저장을 비워 가며 흉내 낸다
  const shave = async (id, name) => { const t = all.find((b) => b.id === id).traits[0]; await tap(`#pet [data-t="${t.id}"]`); await tap('[data-mark=no]'); await tap('[data-finish]'); await fill('#name', name); };
  const sentNow = async () => { await c.evaluate(spy); await tap('[data-send]'); return (await c.evaluate('window.sent')).replace(site.url, ''); };
  await c.size(390, 844, 1, true);
  await c.evaluate('localStorage.clear()'); await go('poodle/');
  await shave('poodle', '가'); await tap('[data-stand]'); await ready('/together/');
  check('내 개 한 마리로 모임이 시작됨', (await count('.gang li')) === 1, await text('#title'));
  const g1 = await sentNow();
  const join = async (id, name) => { await c.evaluate('localStorage.clear()'); await go(g1); await c.evaluate(`document.querySelector('#kind').value = '${id}'`); await tap('[data-go]'); await ready(`/${id}/`); await shave(id, name); await tap('[data-stand]'); await ready('/together/'); return sentNow(); };
  const g2 = await join('maltese', '나');
  check('받은 사람의 개가 옆에 섬', (await count('.gang li')) === 2 && (await text('#title')).includes('2마리'), await text('#title'));
  const g3 = await join('ragdoll', '다');
  await go(g2);
  check('따로 넣은 두 링크를 열면 세 마리가 한 화면에 섬', (await count('.gang li')) === 3 && (await text('#title')).includes('나가 새로 왔어') && (await count('.gang .new')) === 1, await text('#title'));
  check('똑같은 링크를 다시 열어도 늘지 않음', (await go(g3), await count('.gang li')) === 3, await count('.gang li'));
  // 가장 많이 누를 길: 한 마리만 보낸 링크를 받은 두 친구가 따로 넣어도 보낸 사람 화면에서 모인다
  await c.evaluate('localStorage.clear()'); await go('poodle/'); await shave('poodle', '가'); const solo = await sentNow(); const kept = await c.evaluate('JSON.stringify(localStorage)');
  const besides = async (id, name) => { await c.evaluate('localStorage.clear()'); await go(solo); await tap('[data-mine]'); if (id !== 'poodle') { await go(`${id}/`); } await shave(id, name); await tap('[data-stand]'); await ready('/together/'); return sentNow(); };
  const [s1, s2] = [await besides('poodle', '나'), await besides('maltese', '다')];
  await c.evaluate('localStorage.clear()'); await go(s1); await go(s2);
  check('한 마리 링크를 받은 두 친구가 따로 넣어도 세 마리가 모임', (await count('.gang li')) === 3, await text('#title'));
  await c.evaluate(`localStorage.clear(); for (const [k, v] of Object.entries(${kept})) localStorage.setItem(k, v)`); await go(s2);
  check('보낸 기기에서 첫 답장을 열어도 새로 온 개를 알림', (await count('.gang li')) === 2 && (await text('#title')).includes('다가 새로 왔어') && (await count('.gang .new')) === 1, await text('#title'));
  await c.evaluate('localStorage.clear()'); await go(g2); await go(g3);
  for (const wide of [320, 360, 390, 768, 1280]) { await c.size(wide, 800, 1, wide < 700); await sleep(80); const r = await c.evaluate(`(() => { const o = []; if (document.documentElement.scrollWidth > innerWidth) o.push('넘침 ' + document.documentElement.scrollWidth); for (const e of document.querySelectorAll('main button,main select')) if (e.getBoundingClientRect().height < 44) o.push('작은 단추 ' + e.textContent.slice(0, 12)); for (const e of document.querySelectorAll('main p,main li,main b')) if (parseFloat(getComputedStyle(e).fontSize) < 14) o.push('작은 글자'); return o; })()`); check(`폭 ${wide}에서 모임 화면에 넘침, 작은 단추, 작은 글자 없음`, !r.length, r); }
  await c.size(390, 844, 1, true);
  await tap('.gang li:nth-child(2) [data-out]'); await go(g2);
  check('뺀 개는 옛 링크를 열어도 돌아오지 않음', (await count('.gang li')) === 2, await count('.gang li'));
  await c.evaluate('localStorage.clear()'); await go(`together/#g=abcd&d=${encodeURIComponent('zzzz~poodle~smart.n_x.n~<b>~<img src=x onerror=window.hit=1>~<i>말</i>')}&d=bad~none~~~`);
  check('이상한 링크가 와도 그림만 그리고 코드는 돌지 않음', (await count('.gang li')) === 1 && !(await c.evaluate('window.hit ?? 0')) && (await count('.gang img, .gang i')) === 0, await c.evaluate(`document.querySelector('.gang')?.innerHTML.slice(-300)`));
  await c.evaluate('localStorage.clear()'); await go('together/');
  check('링크 없이 열면 무엇을 하는 곳인지와 품종 고르기가 보임', (await text('#title')).includes('나란히') && (await count('#kind option')) > 10, await text('#title'));
  // 보내는 글은 한 일만 적고, 다시 열거나 되돌아와도 고른 것이 어긋나지 않는다
  const fresh = async (at) => { await c.evaluate('localStorage.clear()'); await go(at); };
  const saidNow = async () => { await c.evaluate(spy); await tap('[data-send]'); return c.evaluate('window.said'); };
  await fresh('poodle/'); await tap('[data-mark=yes]'); await sleep(400); await tap('[data-finish]');
  check('깎지 않았으면 깎았다고 보내지 않음', !(await saidNow()).includes('깎았어'), await c.evaluate('window.said'));
  await go((await c.evaluate('window.sent')).replace(site.url, ''));
  check('내가 보낸 링크를 내가 열면 내 것으로 보임', (await text('#after')).includes('네가 고친') && (await c.evaluate(`localStorage.getItem('heard:poodle')`)) === null, await text('#after'));
  await fresh('mixed/'); await tap('[data-tip]'); await tap('[data-finish]');
  check('믹스견은 깎았다고 보내지 않음', !(await saidNow()).includes('깎았어'), await c.evaluate('window.said'));
  await fresh(asking.replace(site.url, '')); await fill('[data-tell]', '한 줄만'); await tap(`#pet [data-t="${w[1].id}"]`); await tap('[data-mark=yes]'); await sleep(400);
  await go(asking.replace(site.url, ''));
  check('물음에 답하다 새로 고쳐도 답이 남음', (await count('[data-finish]')) === 1, await text('#after'));
  await tap('[data-finish]');
  check('고르지 않고 적은 한 줄도 보임', await c.evaluate(`[...document.querySelectorAll('[data-tell]')].some((e) => e.value === '한 줄만')`), await text('#panel'));
  check('답장은 깎았다고 보내지 않음', (await saidNow()).includes('답했어'), await c.evaluate('window.said'));
  const lined = (await c.evaluate('window.sent')).replace(site.url, '');
  await fresh(lined);
  check('받은 화면에도 그 한 줄이 보임', (await text('#panel')).includes('한 줄만'), await text('#panel'));
  await fresh('poodle/'); await tap('[data-tab=ask]');
  for (const t of P.worry.slice(0, 6)) await tap(`#pet [data-t="${t.id}"]`);
  check('여섯째 물음에는 다섯까지라고 알림', (await text('#panel')).includes('다섯 가지까지'), await text('#panel'));
  await c.evaluate(`(() => { const e = document.querySelector('#letter'); e.value = '안녕 나야\\n' + e.value; e.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await tap(`#pet [data-t="${P.worry[0].id}"]`);
  const mail = await c.evaluate(`document.querySelector('#letter').value`);
  check('고친 편지는 물음을 빼도 남음', mail.startsWith('안녕 나야') && !mail.includes(P.worry[0].how) && mail.includes(`1. ${P.worry[1].how}`), mail);
  await fresh('poodle/#m=sma');
  check('잘린 링크는 읽지 못했다고 알림', (await text('#after')).includes('잘려서'), await text('#after'));
  const add = async (id) => { await c.evaluate(`document.querySelector('#kind').value = '${id}'`); await tap('[data-go]'); await ready(`/${id}/`); };
  const up = async () => { await tap('[data-stand]'); await ready('/together/'); };
  await fresh('poodle/'); await shave('poodle', '가'); await up();
  await add('poodle'); await shave('poodle', '나'); await up();
  check('같은 품종을 한 마리 더 넣으면 두 마리가 섬', (await count('.gang li')) === 2, await text('#title'));
  await tap('.gang li:nth-child(2) [data-out]'); await add('poodle'); await tap('[data-finish]'); await up();
  check('뺀 내 개를 다시 세우면 돌아옴', (await count('.gang li')) === 2, await text('#title'));
  await fresh(g1); await add('maltese'); await shave('maltese', '나'); await up();
  await c.evaluate('setTimeout(() => history.back(), 0)'); await sleep(600); await ready('/maltese/');
  if (await count('[data-finish]')) await tap('[data-finish]');
  await up();
  check('뒤로 갔다 다시 세워도 친구 개가 남음', (await count('.gang li')) === 2, await text('#title'));
  await fresh('ragdoll/'); await shave('ragdoll', '나비');
  check('고양이 화면에 개라고 적지 않음', !/친구네 개|우리 개/.test(await text('#after')), await text('#after'));
  await up();
  check('고양이만 있는 모임에 개를 세우라고 하지 않음', !(await text('#title')).includes('개를'), await text('#title'));
  await fresh('maltese/'); await tap('[data-mark=no]'); await sleep(700); await tap('[data-finish]'); await fill('#own', '청소기를 무서워한다'); await tap('[data-own]');
  check('깎고 나서도 말을 붙일 수 있음', (await count('#pet [data-t=own0]')) === 1, await text('#panel'));
  // 어느 품종이든 붙인 말 0개부터 3개까지, 물어볼 말을 고르는 그림까지 글자가 다른 뭉치에 가려지지 않는지 잰다
  const hid = await c.evaluate(`(async () => {
    const { petSvg } = await import('${site.url}lib/pet.mjs'); const { breeds } = await (await fetch('${site.url}breeds.json')).json();
    const z = document.createElement('div'); z.style.cssText = 'position:fixed;left:0;top:0;width:390px;z-index:9;background:#fff'; document.body.append(z);
    const say = ['청소기를무서워한다고함', '공만 보면 미친다', '밤에 코를 곤다']; const out = [];
    for (const b of breeds) for (const o of [...[0, 1, 2, 3].map((k) => ({ own: say.slice(0, k) })), { pick: [] }, { pick: b.worry.slice(0, 5).map((t) => t.id) }]) {
      z.innerHTML = petSvg(b, o);
      for (const t of z.querySelectorAll('[data-t] text')) { const q = t.getBoundingClientRect(); const me = t.closest('[data-t]'); for (let i = 0; i <= 20; i += 1) { const h = document.elementFromPoint(q.left + 1 + ((q.width - 3) * i) / 20, q.top + q.height * 0.55)?.closest('[data-t]'); if (h && h !== me) { out.push(b.name + ' ' + t.textContent + (o.pick ? ' 물음' : ' 붙인 말 ' + o.own.length)); break; } } }
    }
    z.remove(); return [...new Set(out)];
  })()`);
  check('모든 품종에서 글자가 다른 뭉치에 가려지지 않음', hid.length === 0, hid.slice(0, 8));
  // 한 집에 같은 품종이 둘이거나, 돌아오거나, 목록이 바뀌어도 앞서 한 것이 남는다
  const type = (q, v) => c.evaluate(`(() => { const e = document.querySelector('${q}'); e.value = ${JSON.stringify(v)}; e.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await fresh('poodle/'); await shave('poodle', '가'); await up(); await add('poodle'); await shave('poodle', '나'); await up();
  const firstDog = await c.evaluate(`document.querySelector('.gang li a').getAttribute('href')`);
  await go(firstDog.replace('../', '')); await tap('[data-mine]'); await tap('[data-finish]');
  check('둘째를 넣은 뒤에도 첫째를 다시 고침', (await c.evaluate(`document.querySelector('#name').value`)) === '가', await c.evaluate(`document.querySelector('#name').value`));
  await type('#name', '가가'); await up();
  check('첫째를 고쳐도 둘째는 그대로', (await text('.gang')).includes('가가') && (await text('.gang')).includes('나'), await text('.gang'));
  await add('poodle'); await go('together/'); await go('poodle/');
  check('더 넣으려다 그만두면 앞서 고친 개가 남아 있음', (await count('[data-finish]')) === 1, await text('#after'));
  await fresh('poodle/'); await tap('[data-mark=no]'); await sleep(700); await tap('[data-finish]'); await fill('#own', '산책🐶좋아🐶'); await tap('[data-own]');
  check('이모지를 붙여도 글자가 깨지지 않음', !(await text('#pet')).includes('\ufffd') && (await c.evaluate(`(() => { try { encodeURIComponent(document.querySelector('#pet').innerHTML); return 1; } catch { return 0; } })()`)) === 1, await text('#pet'));
  await fresh(`poodle/#q=${P.worry[0].id}.${P.worry[1].id}&m=jo`);
  check('답이 잘린 링크는 물음으로 보이지 않음', (await text('#after')).includes('잘려서') && !(await text('#title')).includes('고민해'), await text('#title'));
  await tap('[data-mark=yes]');
  check('잘렸다는 안내는 다른 것을 누르면 사라짐', !(await text('#after')).includes('잘려서'), await text('#after'));
  await fresh('mixed/#o='); check('믹스견도 잘린 링크를 알림', (await text('#after')).includes('잘려서'), await text('#after'));
  const reply2 = (n, k2) => `poodle/#q=${P.worry[0].id}&m=${P.worry[0].id}.y&n=${encodeURIComponent(n)}${k2}`;
  await fresh(reply2('콩이', '&k=abcd12')); await go(reply2('보리', '&k=abcd12')); const kept3 = await text('#after');
  check('한 집의 두 마리가 답하면 둘 다 보임', ['콩이', '보리'].every((n) => kept3.includes(n)), kept3);
  await fresh(reply2('콩이', '')); await go(reply2('콩이', '&k=abcd12'));
  check('예전 링크를 새 링크로 다시 열어도 한 번만 셈', (await c.evaluate(`JSON.parse(localStorage.getItem('heard:poodle')).length`)) === 1, await c.evaluate(`localStorage.getItem('heard:poodle')`));
  await fresh('poodle/'); await tap('[data-tab=ask]'); for (const t of P.worry.slice(0, 2)) await tap(`#pet [data-t="${t.id}"]`);
  const L = (await c.evaluate(`document.querySelector('#letter').value`)).split('\n');
  await type('#letter', ['2027. 3월에 데려와', L[0], '1. 내 말로 고친 물음', L[2], '고마워'].join('\n')); await tap(`#pet [data-t="${P.worry[0].id}"]`); await tap(`#pet [data-t="${P.worry[2].id}"]`);
  const mail2 = await c.evaluate(`document.querySelector('#letter').value`);
  check('편지의 날짜는 그대로, 고쳐 적은 물음은 빠지고 새 물음은 물음 줄 끝에 듦', mail2 === ['2027. 3월에 데려와', L[0], `1. ${P.worry[1].how}`, `2. ${P.worry[2].how}`, '고마워'].join('\n'), mail2);
  const corgi = await c.evaluate(`fetch('${site.url}breeds.json').then((r) => r.json()).then((d) => d.breeds.find((b) => b.id === 'corgi').more.map((t) => t.id))`);
  await fresh(`corgi/#q=${corgi[0]}`); check('목록에서 밀려난 말을 물은 링크도 읽음', (await text('#title')).includes('고민해'), [corgi, await text('#title')]);
  // 세우러 가던 모임은 뒤로 돌아오거나 다른 탭에서 모임을 열어도 잃지 않는다
  await fresh('poodle/'); await shave('poodle', '콩이'); const from1 = (await saidNow(), await c.evaluate('window.sent')).replace(site.url, '');
  await fresh(from1); await tap('[data-mine]'); await shave('poodle', '나'); await up();
  await c.evaluate('setTimeout(() => history.back(), 0)'); await sleep(600); await ready('/poodle/'); if (await count('[data-finish]')) await tap('[data-finish]'); await up();
  check('친구 링크에서 세우고 뒤로 가서 다시 세워도 친구 개가 남음', (await count('.gang li')) === 2, await text('#title'));
  await fresh(from1); await tap('[data-mine]'); await c.evaluate(`new Promise((ok) => { const f = document.createElement('iframe'); f.src = '${site.url}together/'; f.onload = () => setTimeout(() => { f.remove(); ok(1); }, 1200); document.body.append(f); })`); await shave('poodle', '나'); await up();
  check('다른 자리에서 모임 화면을 열어도 가던 모임에 섬', (await count('.gang li')) === 2, await text('#title'));
  await fresh(from1); await tap('[data-mine]'); await shave('poodle', '나'); await up();
  const mineAt = await c.evaluate(`[...document.querySelectorAll('.gang li')].find((e) => e.innerText.includes('나')).querySelector('a').getAttribute('href')`);
  await go(mineAt.replace('../', '')); await tap('[data-mine]'); await go('maltese/'); await tap('[data-mark=no]'); await sleep(700); await tap('[data-finish]');
  check('내 개만 고치다 그만두면 다른 품종은 그 모임으로 가지 않음', (await text('#after')).includes('친구에게 보내기') && !(await text('#after')).includes('콩이'), await text('#after'));
  await fresh(reply2('', '&k=abcd12')); await go(reply2('콩이', '&k=abcd12'));
  check('이름을 넣어 다시 보낸 답은 한 집으로 셈', (await c.evaluate(`JSON.parse(localStorage.getItem('heard:poodle')).length`)) === 1, await c.evaluate(`localStorage.getItem('heard:poodle')`));
  await go('ragdoll/');
  const last = all.find((b) => b.id === 'ragdoll').traits.at(-1);
  await c.evaluate(`document.querySelector('#pet [data-t="${last.id}"]').focus()`);
  await c.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  await sleep(80);
  check('키보드로 뭉치를 열 수 있음', (await text('#panel h2')) === last.say, await text('#panel h2'));
} catch (e) { bad += 1; console.log('다름', e.message); } finally { await c.close(); site.close(); }
console.log(bad ? `다른 것 ${bad}개` : '모두 맞음');
process.exit(bad ? 1 : 0);
