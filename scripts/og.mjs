// 품종마다 공유 그림(1200x630)을 만든다. 화면과 같은 그림을 쓴다.
//   CHROME=<크롬 위치> node scripts/og.mjs <페이지 폴더>
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { openChrome } from './chrome.mjs';
import { petSvg } from '../lib/pet.mjs';
import { esc, josa, pet } from '../lib/page.mjs';

const dist = path.resolve(process.argv[2] ?? 'dist');
const D = JSON.parse(await readFile(path.join(dist, 'breeds.json'), 'utf8'));
const css = `*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;overflow:hidden;background:#dfe7ea;color:#1d2a30;font-family:"Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif;word-break:keep-all;letter-spacing:-.03em;display:grid;grid-template-columns:640px 1fr;align-items:center}
.pet{padding:0 0 0 24px}.pet svg{display:block;width:100%;max-height:606px;overflow:visible}
.t{padding:0 44px 0 28px}h1{font-size:60px;line-height:1.24;font-weight:700}h1 b{border-bottom:7px solid #c8321f}p{font-size:32px;line-height:1.4;margin-top:26px}.g{font-size:25px;color:#4a5a62;margin-top:34px}`;
const c = await openChrome();
try {
  await mkdir(path.join(dist, 'og'), { recursive: true });
  await c.size(1200, 630);
  for (const b of D.breeds) {
    const some = b.traits.length;
    const h = some ? `AI는<br><b>${esc(b.name)}</b>${josa(b.name, '이', '가').slice(b.name.length)}<br>이렇다고 합니다` : `AI가 말한<br><b>${esc(b.name)}</b>입니다`;
    const p = some ? `우리 ${pet(b)}와 다른 털은 ${b.kind === 'cat' ? '깎으십시오' : '깎아 주십시오'}` : '어떤 개인지 붙여 주십시오';
    await c.evaluate(`(async () => { document.documentElement.innerHTML = ${JSON.stringify(`<head><style>${css}</style></head><body><div class="pet">${petSvg(b)}</div><div class="t"><h1>${h}</h1><p>${p}</p><p class="g">GenRank.com의 AI 답 ${some ? b.answers : D.mixed.answers}개에서 셌습니다</p></div></body>`)}; await document.fonts.ready; await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); })()`);
    await writeFile(path.join(dist, 'og', `${b.id}.png`), await c.shot());
  }
  const { asks } = JSON.parse(await readFile('data/breeds.json', 'utf8'));
  for (const a of asks) {
    await c.evaluate(`(async () => { document.documentElement.innerHTML = ${JSON.stringify(`<head><style>${css}h1{font-size:52px}</style></head><body><div class="pet">${petSvg(a.pets[0])}</div><div class="t"><h1>"${esc(a.text)}"라고 물으면</h1><p>AI는 이런 ${esc(josa(a.pets[0].name, '을', '를'))} 말합니다</p><p class="g">GenRank.com의 이 질문에 AI가 한 답 ${a.of}개에서 셌습니다</p></div></body>`)}; await document.fonts.ready; await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); })()`);
    await writeFile(path.join(dist, 'og', `q-${a.slug}.png`), await c.shot());
  }
  console.log(`공유 그림 ${D.breeds.length + asks.length}장`);
} finally { await c.close(); }
