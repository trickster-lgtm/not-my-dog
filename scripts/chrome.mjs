// 창 없는 크롬 하나를 띄워 탭 하나를 다룬다. CHROME에 크롬 위치를 넣는다.
import { spawn } from 'node:child_process';
import { rmSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

// 이 실행이 만든 프로필 폴더 하나만 지운다. 크롬이 파일을 놓을 때까지 몇 번 다시 한다.
const RETRY = { recursive: true, force: true, maxRetries: 10, retryDelay: 300 };

// 크롬을 띄우고, 어떻게 끝나든(오류, 중간에 멈춤) 크롬과 프로필 폴더를 남기지 않는다.
export async function launch(chrome, prefix = 'tire-chrome-') {
  const profile = await mkdtemp(path.join(os.tmpdir(), prefix));
  const proc = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--disable-component-update', '--disable-background-networking', ...(process.env.CI ? ['--no-sandbox'] : []), 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const gone = new Promise((ok) => proc.once('exit', ok));
  const last = () => {
    proc.kill();
    for (let n = 1; ; n++) {
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 300);
      try { rmSync(profile, { recursive: true, force: true }); return; } catch (e) {
        if (n === 20) { console.error('프로필 폴더를 못 지웠습니다.', profile, e.code); return; }
      }
    }
  };
  process.once('exit', last);
  for (const s of ['SIGINT', 'SIGTERM']) process.once(s, () => process.exit(1));
  if (process.env.CHROME_LIMIT) setTimeout(() => { console.error(`${process.env.CHROME_LIMIT}초를 넘겨 멈춥니다.`); process.exit(1); }, process.env.CHROME_LIMIT * 1000).unref();
  const clean = async () => {
    await Promise.race([gone, new Promise((r) => setTimeout(r, 5000).unref())]);
    if (proc.exitCode === null) { proc.kill(); await gone; }
    // 다른 프로그램이 폴더를 잡고 있어 못 지워도 검사 결과를 바꾸지 않는다. 끝날 때 last가 한 번 더 지운다
    try { await rm(profile, RETRY); } catch { return; }
    process.off('exit', last);
  };
  return { proc, clean };
}

// 크롬이 뜨고도 대답하지 않을 때가 있다. 그때는 끄고 새로 띄우고, 세 번 안 되면 실패로 끝낸다.
export async function openChrome(chrome = process.env.CHROME) {
  if (!chrome) throw new Error('CHROME에 크롬 위치를 넣어야 합니다.');
  for (let n = 1; ; n++) {
    try { return await open(chrome); } catch (e) { if (n === 3) throw e; console.error(`${e.message} 새로 띄웁니다.`); }
  }
}

// 대답을 기다리는 가장 긴 시간(밀리초). 띄울 때와 한 번 시킨 일
const START = 30000;
const ANSWER = 60000;
const within = (job, ms, what) => { let t; return Promise.race([job, new Promise((_, no) => { t = setTimeout(() => no(new Error(`${what} ${ms / 1000}초 동안 대답이 없습니다.`)), ms); })]).finally(() => clearTimeout(t)); };

async function open(chrome) {
  const { proc, clean } = await launch(chrome);
  try { return await within(connect(proc, clean), START, '크롬이'); } catch (e) { proc.kill(); await clean(); throw e; }
}

async function connect(proc, clean) {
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
    if (!w) return;
    if (d.error) w.no(new Error(d.error.message)); else w.ok(d.result);
  });
  const send = (method, params = {}) => within(new Promise((ok, no) => { wait.set(++id, { ok, no }); ws.send(JSON.stringify({ id, method, params, sessionId })); }), ANSWER, `크롬이 ${method}에`);
  const once = (name) => within(new Promise((ok) => events.push({ name, ok })), ANSWER, `크롬이 ${name}을`);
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
    close: async () => { sessionId = undefined; send('Browser.close').catch(() => {}); await clean(); },
  };
}
