// 이 기기에 남기는 것과 보내기. 저장이 막힌 브라우저에서도 화면은 그대로 돈다
import { packGang, readGang } from './gang.mjs';

// 막혔을 때 이 화면에 있는 동안만 기억하는 자리
const here = new Map();
export const store = {
  get(k) { if (here.has(k)) return here.get(k); try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); here.delete(k); } catch { here.set(k, v); } },
  json(k) { try { return JSON.parse(store.get(k)); } catch { return null; } },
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
// 같은 품종을 여러 마리 키우면 지금 고치는 한 마리만 pet:에 있고, 나머지는 이름표마다 was:에 있다
const olds = (breed) => { const l = store.json(`old:${breed}`); return Array.isArray(l) ? l : []; };
export const ours = (breed, key) => Boolean(key) && (key === myKey(breed, false) || olds(breed).includes(key));
// 고치던 개를 옆으로 치우고 key의 개를 꺼낸다. key가 없으면 새 개로 시작한다
export function turn(breed, key = null, pet = null) {
  const k = myKey(breed, Boolean(store.get(`pet:${breed}`)));
  if (k && k === key) return;
  const rest = olds(breed).filter((x) => x !== k && x !== key);
  if (k) store.set(`was:${k}`, store.get(`pet:${breed}`));
  store.set(`old:${breed}`, JSON.stringify([...rest, ...(k ? [k] : [])].slice(-12)));
  store.set(`pet:${breed}`, key ? store.get(`was:${key}`) ?? pet : null);
  store.set(`key:${breed}`, key);
  if (key) store.set(`was:${key}`, null);
}
export const pets = (breed) => [{ key: myKey(breed, Boolean(store.get(`pet:${breed}`))), pet: store.json(`pet:${breed}`) }, ...olds(breed).map((key) => ({ key, pet: store.json(`was:${key}`) }))].filter((x) => x.key && x.pet);
// 새 개를 넣으려다 그만두었으면 앞서 고친 개로 돌아온다
export function settle(breed) { if (!store.get(`pet:${breed}`)) { const l = pets(breed).at(-1); if (l) turn(breed, l.key); } }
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
