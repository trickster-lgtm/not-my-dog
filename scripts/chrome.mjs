// 창 없는 크롬 하나를 띄워 탭 하나를 다룬다. CHROME에 크롬 위치를 넣는다.
import { spawn } from 'node:child_process';
import { mkdtemp } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

export async function openChrome(chrome = process.env.CHROME) {
  if (!chrome) throw new Error('CHROME에 크롬 위치를 넣어야 합니다.');
  const profile = await mkdtemp(path.join(os.tmpdir(), 'tire-chrome-'));
  const proc = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', ...(process.env.CI ? ['--no-sandbox'] : []), 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const wsUrl = await new Promise((ok, no) => {
    let t = '';
    proc.stderr.on('data', (d) => { t += d; const m = t.match(/ws:\/\/\S+/); if (m) ok(m[0]); });
    proc.on('exit', () => no(new Error('크롬이 바로 꺼졌습니다.')));
    setTimeout(() => no(new Error('크롬이 20초 안에 뜨지 않았습니다.')), 20000).unref();
  });
  const ws = new WebSocket(wsUrl);
  await new Promise((r) => ws.addEventListener('open', r, { once: true }));
  let id = 0;
  let sessionId;
  const wait = new Map();
  const events = [];
  ws.addEventListener('message', (m) => {
    const d = JSON.parse(m.data);
    if (!d.id) {
      for (const e of events.filter((x) => x.name === d.method)) { events.splice(events.indexOf(e), 1); e.ok(d.params); }
      return;
    }
    const w = wait.get(d.id);
    wait.delete(d.id);
    if (d.error) w.no(new Error(d.error.message)); else w.ok(d.result);
  });
  const send = (method, params = {}) => new Promise((ok, no) => { wait.set(++id, { ok, no }); ws.send(JSON.stringify({ id, method, params, sessionId })); });
  const once = (name) => new Promise((ok) => events.push({ name, ok }));
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  sessionId = (await send('Target.attachToTarget', { targetId, flatten: true })).sessionId;
  await send('Page.enable');
  return {
    send,
    evaluate: async (expression) => {
      const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
      return r.result.value;
    },
    async goto(url) {
      const loaded = once('Page.loadEventFired');
      await send('Page.navigate', { url });
      await loaded;
      await send('Runtime.evaluate', { expression: 'document.fonts.ready.then(() => 1)', awaitPromise: true });
    },
    size: (width, height, deviceScaleFactor = 1, mobile = false) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile }),
    // 컴퓨터가 바쁘면 크롬이 그림을 못 줄 때가 있다. 쉬었다 다시 찍고, 다섯 번 안 되면 실패로 끝낸다.
    async shot(params = {}) {
      for (let n = 1; ; n++) {
        try { return Buffer.from((await send('Page.captureScreenshot', { format: 'png', ...params })).data, 'base64'); } catch (e) {
          if (n === 5 || !/capture screenshot/.test(e.message)) throw e;
          await new Promise((r) => setTimeout(r, 300 * n));
        }
      }
    },
    close: async () => { sessionId = undefined; await send('Browser.close').catch(() => {}); },
  };
}
