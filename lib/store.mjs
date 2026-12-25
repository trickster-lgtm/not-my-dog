// 이 기기에 남기는 것과 보내기. 저장이 막힌 브라우저에서도 화면은 그대로 돈다
import { packGang, readGang } from './gang.mjs';

export const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* 저장이 막힌 브라우저 */ } },
  json(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
};
export const newKey = () => [...crypto.getRandomValues(new Uint8Array(6))].map((x) => (x % 36).toString(36)).join('');
// 이 기기에서 고친 개의 이름표. 다시 고쳐 넣어도 한 마리로 센다
export function myKey(breed, make = true) {
  const k = store.get(`key:${breed}`);
  if (k || !make) return k;
  const made = newKey();
  store.set(`key:${breed}`, made);
  return made;
}
export const gangs = () => { const l = store.json('gangs'); return Array.isArray(l) ? l.filter((x) => typeof x === 'string') : []; };
export const loadGang = (D, id) => (id ? readGang(D, store.get(`gang:${id}`)) : null);
export function saveGang(g) {
  store.set(`gang:${g.id}`, packGang(g));
  store.set('gangs', JSON.stringify([g.id, ...gangs().filter((x) => x !== g.id)].slice(0, 8)));
}

export async function share(url, text, out) {
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: document.title, text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const box = document.querySelector(out);
  try { await navigator.clipboard.writeText(`${text}\n${url}`); box.textContent = '글이랑 링크를 복사했어. 친구에게 붙여 넣어.'; } catch { box.textContent = '이 링크를 보내 줘. '; box.append(Object.assign(document.createElement('a'), { href: url, textContent: url })); }
}
