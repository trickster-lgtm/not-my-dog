// README의 화면 그림을 다시 찍고, 자료가 늦거나 끊겼을 때와 주소가 틀렸을 때의 안내가 README의 표와 같은지 본다.
//   CHROME=<크롬 위치> node scripts/states.mjs <페이지 폴더>
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { openChrome } from './chrome.mjs';
import { serve } from './serve.mjs';

const site = await serve(path.resolve(process.argv[2] ?? 'dist'));
const docs = path.join(import.meta.dirname, '../docs');
const readme = await readFile(path.join(docs, '../README.md'), 'utf8');
const c = await openChrome();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const click = (q) => c.evaluate(`document.querySelector(${JSON.stringify(q)}).dispatchEvent(new MouseEvent('click', { bubbles: true }))`);
const save = async (f) => { await sleep(700); await writeFile(path.join(docs, f), await c.shot()); };
const go = async (p) => { await c.goto('about:blank'); await c.goto(site.url + p); await sleep(300); };
const patch = (body) => c.send('Page.addScriptToEvaluateOnNewDocument', { source: `{ const f = window.fetch; window.fetch = ${body}; }` });
const CASES = [
  { file: 'slow', want: '자료를 받는 데 시간이 걸리고 있어', patch: '(...a) => new Promise((r) => setTimeout(r, 9000)).then(() => f(...a))', wait: 3000 },
  { file: 'error', want: '자료를 받지 못해서 뭉치를 누를 수 없어', patch: "() => Promise.resolve(new Response('', { status: 503 }))", wait: 500 },
  { file: 'offline', want: '인터넷이 끊겨서 자료를 받지 못했어', patch: "(Object.defineProperty(navigator, 'onLine', { get: () => false }), () => Promise.reject(new TypeError('offline')))", wait: 500 },
];
let bad = 0;
try {
  await mkdir(path.join(docs, 'states'), { recursive: true });
  await c.size(390, 844, 2, true);
  // 처음 온 사람에게 바리캉이 한 줄 깎아 보이는 때를 찍는다
  await go(''); await sleep(800);
  await save('first.png');
  await c.evaluate(`localStorage.setItem('rubbed', '1')`);
  await c.size(1366, 650, 1, false);
  await go('');
  await save('pc.png');
  await c.size(390, 844, 2, true);
  await go('poodle/');
  // 그날 자료에 없는 말이면 다른 말을 누른다
  const have = await c.evaluate(`[...document.querySelectorAll('#pet [data-t]')].map((e) => e.dataset.t)`);
  await click(`[data-t=${have.includes('lessshed') ? 'lessshed' : have[1]}]`); await click('[data-mark=no]'); await sleep(900);
  await click(`[data-t=${have.includes('alone') ? 'alone' : have.at(-1)}]`); await click('[data-mark=very]'); await sleep(500);
  await click('[data-finish]');
  await c.evaluate(`{ const n = document.querySelector('#name'); n.value = '콩이'; n.dispatchEvent(new Event('input', { bubbles: true })); scrollTo(0, 0); }`);
  await save('card.png');
  await c.evaluate('localStorage.clear(); localStorage.setItem("rubbed", "1")');
  // 고른 말은 그날 자료에 있는 것에서 가져온다
  const D = await c.evaluate(`fetch('../breeds.json').then((r) => r.json()).then((d) => d.breeds.map((b) => ({ id: b.id, t: b.traits.map((t) => t.id) })))`);
  const dogs = [['poodle', '콩이', '', ['lessshed.n', 'alone.v']], ['maltese', '두부', '', ['sweet.n', 'tears.v']], ['shihtzu', '보리', 'gray', ['mild.n', 'lazy.n']], ['pomeranian', '몽이', 'cream', ['bark.n', 'sweet.n']]]
    .map(([id, name, fur, m], i) => { const t = D.find((b) => b.id === id).t; return `dog${i}~${id}~${m.filter((x) => t.includes(x.split('.')[0])).join('_') || `${t[0]}.n`}~${fur}~${name}`; });
  await go(`together/#g=docs1&${dogs.map((d) => `d=${encodeURIComponent(d)}`).join('&')}`);
  await save('together.png');
  await c.evaluate('localStorage.clear(); localStorage.setItem("rubbed", "1")');
  await go('poodle/');
  await click('[data-tab=ask]'); await sleep(300);
  const list = await c.evaluate(`[...document.querySelectorAll('#pet [data-t]')].map((e) => e.dataset.t)`);
  for (const t of [...['alone', 'bark', 'joints'].filter((x) => list.includes(x)), ...list].slice(0, 3)) { await click(`[data-t=${t}]`); await sleep(200); }
  await save('ask.png');
  await c.evaluate('localStorage.clear(); localStorage.setItem("rubbed", "1")');
  for (const k of CASES) {
    const added = await patch(k.patch);
    await c.goto('about:blank');
    await c.goto(`${site.url}poodle/`);
    await sleep(k.wait);
    const said = await c.evaluate(`document.querySelector('.notice')?.textContent ?? ''`);
    const ok = said.includes(k.want) && readme.includes(k.want);
    if (!ok) bad += 1;
    console.log(ok ? '맞음' : '다름', k.file, said);
    await c.evaluate(`document.querySelector('.notice')?.scrollIntoView({ block: 'center' })`);
    await save(`states/${k.file}.png`);
    await c.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: added.identifier });
  }
} finally { site.close(); await c.close(); }
process.exitCode = bad ? 1 : 0;
