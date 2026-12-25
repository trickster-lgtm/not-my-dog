// GenRank.com API v2 읽기. 키는 서버와 빌드에서만 쓰고 결과 파일에는 넣지 않는다.
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile, rename } from 'node:fs/promises';
import path from 'node:path';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function readKey(env = process.env) {
  let raw = env.GENRANK_API_KEY;
  if (!raw && env.GENRANK_KEY_FILE) raw = await readFile(env.GENRANK_KEY_FILE, 'utf8');
  const key = (raw ?? '').replace(/^\uFEFF/, '').trim();
  if (!key) throw new Error('GENRANK_API_KEY가 없습니다.');
  if (!/^grk_\S+$/.test(key)) throw new Error('키 모양이 다릅니다. grk_로 시작하는 한 줄이어야 합니다.');
  return key;
}

export class QuotaError extends Error {}

export class GenRank {
  constructor({ key, base = 'https://www.genrank.com/api/v2', cacheDir, reserve = 50, perMinute = null, maxWaitSeconds = 90 }) {
    Object.defineProperty(this, 'key', { value: key, enumerable: false });
    Object.assign(this, { base, cacheDir, reserve, perMinute: perMinute ?? 8, followLimit: perMinute === null, maxWaitSeconds });
    this.nextAt = 0;
    this.dayLeft = null;
    this.monthLeft = null;
    this.calls = 0;
  }

  // cost: 이 요청이 하루 한도에서 쓰는 건수(/questions/results는 질문 수만큼)
  async get(route, params = {}, { cost = 1, refresh = false, store = true } = {}) {
    const q = new URLSearchParams(Object.entries({ language: 'ko', ...params }).sort());
    const id = `${route}?${q}`;
    const file = path.join(this.cacheDir, createHash('sha256').update(id).digest('hex').slice(0, 24) + '.json');
    let kept = null;
    try { kept = JSON.parse(await readFile(file, 'utf8')); } catch (e) { if (e.code !== 'ENOENT') throw e; }
    if (kept && !refresh) return kept.body;

    for (let tries = 0; tries < 4; tries++) {
      if (this.dayLeft !== null && this.dayLeft - cost < this.reserve) {
        throw new QuotaError(`오늘 남은 ${this.dayLeft}건 가운데 ${this.reserve}건은 남겨 둡니다.`);
      }
      if (this.monthLeft !== null && this.monthLeft < cost) throw new QuotaError(`이번 달 남은 건수가 ${this.monthLeft}건입니다.`);
      const wait = this.nextAt - Date.now();
      if (wait > 0) await sleep(wait);
      this.nextAt = Date.now() + 60000 / this.perMinute;
      const headers = { Authorization: `Bearer ${this.key}` };
      if (kept?.etag) headers['If-None-Match'] = kept.etag;
      const res = await fetch(`${this.base}${id}`, { headers, redirect: 'error' });
      this.calls++;
      const left = res.headers.get('x-quota-remaining');
      if (left !== null) this.dayLeft = Number(left);
      this.dayLimit = res.headers.get('x-quota-limit') ?? this.dayLimit;
      const month = res.headers.get('x-quota-month-remaining');
      if (month !== null) this.monthLeft = Number(month);
      const minute = Number(res.headers.get('x-ratelimit-limit'));
      if (minute) {
        this.minuteLimit = minute;
        // 분 한도는 평일 30, 일요일 10이라 응답이 알려 주는 값보다 조금 느리게 맞춘다
        if (this.followLimit) { this.perMinute = Math.max(1, minute - 2); this.nextAt = Math.min(this.nextAt, Date.now() + 60000 / this.perMinute); }
      }
      if (res.status === 304 && kept) return kept.body;
      const body = await res.json().catch(() => null);
      if (res.ok && body) {
        if (!store) return body;
        await mkdir(this.cacheDir, { recursive: true });
        const stale = res.headers.get('x-genrank-stale');
        await writeFile(file + '.tmp', JSON.stringify({ id, at: new Date().toISOString(), etag: res.headers.get('etag'), stale, body }));
        await rename(file + '.tmp', file);
        return body;
      }
      if (body?.code === 'QUOTA_EXCEEDED') throw new QuotaError(body.error);
      const after = Number(res.headers.get('retry-after') ?? 5);
      if ((res.status === 429 || res.status === 503) && after <= this.maxWaitSeconds) {
        this.nextAt = Date.now() + (after + 1) * 1000;
        continue;
      }
      throw new Error(`${route} ${res.status} ${body?.code ?? ''} ${body?.error ?? ''}`.trim());
    }
    throw new Error(`${route} 네 번 모두 실패`);
  }
}
