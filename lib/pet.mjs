// 개와 고양이 그림. 맨몸 위에 AI가 한 말을 털 뭉치로 붙인다. 뭉치 크기는 그 말이 나온 AI 답의 수로만 정한다.
const INK = '#1d2a30';
const W = 2;
const f = (n) => (Math.round(n * 10) / 10).toString();

// 품종마다 다른 것: 털색, 선색, 살색, 털결, 귀, 주둥이 길이, 다리 길이, 꼬리
export const LOOK = {
  poodle: { fur: '#b5683a', line: '#74401f', skin: '#efc3a4', coat: 'curly', ear: 'flop', snout: 58, leg: 1, tail: 'up' },
  maltese: { fur: '#fbf7ee', line: '#8a7f6d', skin: '#f2cdb8', coat: 'long', ear: 'flop', snout: 34, leg: 0.82, tail: 'curl', dark: true },
  bichon: { fur: '#fffdf8', line: '#8f8879', skin: '#f3d0bd', coat: 'curly', ear: 'none', snout: 34, leg: 0.86, tail: 'curl', dark: true },
  shihtzu: { fur: '#d9b48a', line: '#7b5a38', skin: '#f0cbb0', coat: 'long', ear: 'flop', snout: 22, leg: 0.74, tail: 'curl', dark: true },
  pomeranian: { fur: '#e39a48', line: '#8b5418', skin: '#f3cba8', coat: 'fluffy', ear: 'prick', snout: 34, leg: 0.8, tail: 'curl', dark: true },
  retriever: { fur: '#dca650', line: '#8a5f1e', skin: '#f0cda6', coat: 'smooth', ear: 'flop', snout: 56, leg: 1.04, tail: 'plume', dark: true },
  yorkie: { fur: '#a9713d', line: '#4b3a33', skin: '#efc6a5', coat: 'long', ear: 'prick', snout: 32, leg: 0.78, tail: 'up' },
  schnauzer: { fur: '#7f8488', line: '#3c4246', skin: '#e3c3b2', coat: 'smooth', ear: 'fold', snout: 50, leg: 0.96, tail: 'up', beard: true },
  corgi: { fur: '#d98840', line: '#80481a', skin: '#f3d0b0', coat: 'smooth', ear: 'big', snout: 48, leg: 0.5, tail: 'none', dark: true },
  samoyed: { fur: '#ffffff', line: '#83909a', skin: '#f1d0c0', coat: 'fluffy', ear: 'prick', snout: 46, leg: 1, tail: 'curl', dark: true },
  collie: { fur: '#3a3c40', line: '#17181b', skin: '#f0d2c0', coat: 'fluffy', ear: 'fold', snout: 54, leg: 1, tail: 'plume' },
  chihuahua: { fur: '#d9a066', line: '#7a4a1d', skin: '#f3cfae', coat: 'smooth', ear: 'big', snout: 30, leg: 0.72, tail: 'up', dark: true },
  jindo: { fur: '#f3e3c3', line: '#8b7345', skin: '#efcdb0', coat: 'smooth', ear: 'prick', snout: 52, leg: 1.02, tail: 'curl', dark: true },
  shepherd: { fur: '#8a5a2f', line: '#3b2714', skin: '#e9c19c', coat: 'smooth', ear: 'prick', snout: 60, leg: 1.04, tail: 'plume' },
  frenchie: { fur: '#6b6d73', line: '#2e3034', skin: '#e6c3b4', coat: 'smooth', ear: 'big', snout: 16, leg: 0.68, tail: 'none' },
  beagle: { fur: '#a65f2b', line: '#58300f', skin: '#f4dcc6', coat: 'smooth', ear: 'flop', snout: 50, leg: 0.88, tail: 'up' },
  pug: { fur: '#d8b98a', line: '#5c4630', skin: '#eccdb0', coat: 'smooth', ear: 'fold', snout: 14, leg: 0.72, tail: 'curl', dark: true },
  cavalier: { fur: '#a5522c', line: '#5a2a13', skin: '#f6e0cf', coat: 'long', ear: 'flop', snout: 32, leg: 0.8, tail: 'plume' },
  coton: { fur: '#fffefb', line: '#8d877b', skin: '#f2d2c2', coat: 'long', ear: 'flop', snout: 30, leg: 0.8, tail: 'curl', dark: true },
  mixed: { fur: '#c79a62', line: '#6d4a26', skin: '#efc7a6', coat: 'smooth', ear: 'odd', snout: 52, leg: 1, tail: 'up', dark: true },
  ragdoll: { fur: '#f1e6d6', line: '#7f6b5b', skin: '#f0cfc0', coat: 'fluffy', ear: 'cat', leg: 0.86, tail: 'cat', dark: true, eye: '#3f7fb5' },
  mainecoon: { fur: '#9b7650', line: '#4d3822', skin: '#ecc8b0', coat: 'fluffy', ear: 'lynx', leg: 1, tail: 'cat', eye: '#8d9a2c' },
  siamese: { fur: '#ead9bf', line: '#5b4636', skin: '#e9c9b4', coat: 'smooth', ear: 'cat', leg: 1.04, tail: 'cat', dark: true, eye: '#3f7fb5', mask: '#5b4636' },
  koshort: { fur: '#e0a562', line: '#80511f', skin: '#f0ccb2', coat: 'smooth', ear: 'cat', leg: 0.94, tail: 'cat', dark: true, eye: '#7d9a35' },
  fold: { fur: '#a4adb3', line: '#525c63', skin: '#eac9bb', coat: 'smooth', ear: 'folded', leg: 0.8, tail: 'cat', dark: true, eye: '#c98a1b' },
  russian: { fur: '#7f93a3', line: '#3d4d5a', skin: '#e4c6bb', coat: 'smooth', ear: 'cat', leg: 1, tail: 'cat', eye: '#5a9a4e' },
  british: { fur: '#8d99a6', line: '#434d58', skin: '#e6c8bd', coat: 'smooth', ear: 'cat', leg: 0.78, tail: 'cat', dark: true, eye: '#d08a1c' },
  abyssinian: { fur: '#b8713a', line: '#5f3513', skin: '#f0caa8', coat: 'smooth', ear: 'cat', leg: 1.06, tail: 'cat', eye: '#8d9a2c' },
  american: { fur: '#a9adb0', line: '#3c4246', skin: '#e9cbbd', coat: 'smooth', ear: 'cat', leg: 0.94, tail: 'cat', dark: true, eye: '#7d9a35' },
  persian: { fur: '#f4ead8', line: '#8c7a5e', skin: '#f1cfc0', coat: 'long', ear: 'cat', leg: 0.74, tail: 'cat', dark: true, eye: '#c98a1b' },
};

// 주인이 고른 털색
const FUR = {
  white: { fur: '#fffdf8', line: '#8f8879', dark: true }, cream: { fur: '#eed3a6', line: '#8a6a3a', dark: true }, brown: { fur: '#a9633a', line: '#653719', dark: false },
  gray: { fur: '#6f777c', line: '#3a4146', dark: false }, black: { fur: '#38383b', line: '#0f0f11', dark: false },
};
export const lookOf = (id, fur) => ({ ...LOOK[id], ...(FUR[fur] ?? {}) });

// 뭉치 자리는 많이 나온 말부터 몸통, 머리, 가슴, 엉덩이, 꼬리, 다리 셋
const SLOT = [
  { x: 216, y: 230, cap: 82, tx: 226, ty: 222, w: 94 }, { x: 122, y: 142, cap: 66 }, { x: 110, y: 266, cap: 54 }, { x: 308, y: 280, cap: 46 },
  { x: 336, y: 142, cap: 40 }, { x: 110, y: 372, cap: 36 }, { x: 191, y: 374, cap: 36 }, { x: 306, y: 372, cap: 36 },
];
// 여덟 자리가 다 찼을 때 주인의 말을 붙일 자리: 등 위, 엉덩이 뒤, 뒷다리 사이
const EXTRA = [{ x: 262, y: 116, cap: 38 }, { x: 352, y: 212, cap: 36 }, { x: 246, y: 378, cap: 36 }];
const MIN = 35;

// 머리 뭉치의 글은 개는 눈 오른쪽, 고양이는 이마에 둔다
export function layout(traits, cat = false, max = Math.max(1, ...traits.map((t) => t.n))) {
  return traits.map((t, i) => ({ ...t, ...SLOT[i], r: Math.max(i === 1 && cat ? 42 : MIN, Math.min(SLOT[i].cap, 82 * Math.sqrt(t.n / max))), ...(i !== 1 ? {} : cat ? { tx: 122, ty: 121, w: 92, max: 17 } : { tx: 128, ty: 143, w: 84, max: 24 }) }));
}

const rnd = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

// 털결마다 다른 테두리
function outline(cx, cy, r, coat, seed = 7) {
  const R = rnd(seed * 97 + Math.round(cx * 3 + cy));
  const at = (a, k) => `${f(cx + k * Math.cos(a))} ${f(cy + k * Math.sin(a))}`;
  const n = { curly: Math.max(9, Math.round(r / 5)), fluffy: Math.max(14, Math.round(r / 2.6)), long: Math.max(13, Math.round(r / 3)), smooth: Math.max(16, Math.round(r / 2.8)) }[coat];
  let d = `M${at(-1.2, r)}`;
  for (let i = 1; i <= n; i += 1) {
    const a0 = ((i - 1) / n) * 2 * Math.PI - 1.2;
    const a = (i / n) * 2 * Math.PI - 1.2;
    const mid = (a0 + a) / 2;
    if (coat === 'curly') { const q = f((r * 2.5) / n); d += `A${q} ${q} 0 0 1 ${at(a, r)}`; continue; }
    // 긴 털은 아래로 흐르고, 부푼 털은 바깥으로 뻗고, 짧은 털은 거의 매끈하다
    const down = Math.max(0, Math.sin(mid));
    const out = coat === 'fluffy' ? r * (1.13 + R() * 0.07) : coat === 'long' ? r * (1.03 + down * (0.2 + R() * 0.12)) : r * (1.045 + R() * 0.02);
    const tip = coat === 'long' ? mid + (Math.PI / 2 - mid) * 0.05 * down : mid + 0.09;
    d += `Q${at(a0 + (mid - a0) * 0.5, (r + out) / 2 * 1.01)} ${at(tip, out)}Q${at(mid + (a - mid) * 0.4, (r + out) / 2 * 0.985)} ${at(a, r)}`;
  }
  return `${d}Z`;
}

const safe = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const say2 = (say) => {
  const w = say.split(' ');
  if (w.length === 1) return [say];
  let best = null;
  for (let i = 1; i < w.length; i += 1) { const a = w.slice(0, i).join(' '); const b = w.slice(i).join(' '); const m = Math.max(a.length, b.length); if (!best || m < best.m) best = { m, l: [a, b] }; }
  return best.l;
};

// 주인이 붙인 말에 띄어쓰기가 없으면 뭉치 밖으로 나가지 않게 셋까지 나눈다
const chop = (say) => { const c = [...say]; const n = c.length > 8 ? 3 : c.length > 5 ? 2 : 1; const k = Math.ceil(c.length / n); return Array.from({ length: n }, (_, i) => c.slice(i * k, (i + 1) * k).join('')).filter(Boolean); };

// 수를 적는 가장 작은 뭉치의 반지름
const NUM = 42;

function label(p, look, { struck = false, strong = false, bare = false, mine = false } = {}) {
  const lines = p.own && !p.say.includes(' ') ? chop(p.say) : say2(p.say);
  const longest = Math.max(...lines.map((l) => l.length));
  const wide = p.w ?? p.r * 1.74;
  // 수는 15보다 작게 적지 않는다. 뭉치 안에 다 들어가지 않으면 적지 않고, 누르면 아래 칸에 나온다
  const num = p.own || p.ask || p.r < NUM ? '' : `답 ${p.n}개`;
  const size = Math.max(15.5, Math.min(p.max ?? 30, wide / (longest * 0.88), p.r / (lines.length === 1 ? 1.7 : num ? 2.15 : 1.9)));
  const c = struck ? '#55646c' : strong ? '#fff' : mine ? '#a02a18' : bare || look.dark ? INK : '#fff';
  const x = Math.min(p.tx ?? p.x, p.own ? 387 - longest * size * 0.44 : 390);
  const y0 = (p.ty ?? p.y) - ((lines.length - 1) * size * 1.14) / 2 - (num ? 6 : 0);
  const y = (i) => y0 + i * size * 1.14 + size * 0.34;
  const words = `${lines.map((l, i) => `<text x="${f(x)}" y="${f(y(i))}" font-size="${f(size)}">${safe(l)}</text>`).join('')}${num ? `<text x="${f(x)}" y="${f(y(lines.length - 1) + 18)}" font-size="15" font-weight="400" letter-spacing="-.3">${num}</text>` : ''}`;
  const g = (extra, body) => `<g fill="${c}" text-anchor="middle" font-weight="700" letter-spacing="-.6"${extra}>${body}</g>`;
  if (!struck) return g('', words);
  // 깎은 말: 살색 테를 먼저 깔고 글자와 가는 금을 얹는다
  const cut = lines.map((l, i) => { const h = l.length * size * 0.42; return `<path d="M${f(x - h)} ${f(y(i) - size * 0.3)}H${f(x + h)}" stroke="${c}" stroke-width="1.8"/>`; }).join('');
  return g(` stroke="${look.skin}" stroke-width="6" stroke-linejoin="round"`, words) + g('', words + cut);
}

function ears(look, back, bare) {
  const s = `fill="${look.fur}" stroke="${look.line}" stroke-width="${W}" stroke-linejoin="round"`;
  const inner = `fill="${look.skin}" stroke="none"`;
  const E = {
    none: ['', ''],
    flop: ['', `<path d="M164 96Q198 92 202 134Q204 176 186 184Q170 180 172 148Q172 116 160 104Z" ${s}/>`],
    prick: [`<path d="M88 98L92 58L118 86Z" ${s}/>`, `<path d="M124 88L150 50L162 100Z" ${s}/><path d="M135 86L149 64L155 94Z" ${inner}/>`],
    big: [`<path d="M84 100Q78 52 90 36Q110 48 118 88Z" ${s}/>`, `<path d="M122 88Q130 42 156 26Q174 56 164 102Z" ${s}/><path d="M133 86Q140 54 154 42Q164 62 156 94Z" ${inner}/>`],
    fold: [`<path d="M86 94L94 66L118 86Q100 92 90 108Z" ${s}/>`, `<path d="M126 86L152 62L166 100Q150 96 138 112Z" ${s}/>`],
    odd: [`<path d="M88 98L92 56L118 86Z" ${s}/>`, `<path d="M130 88L156 68L176 104Q160 104 150 122Z" ${s}/>`],
    cat: [`<path d="M66 108L70 56L106 86Z" ${s}/>`, `<path d="M124 84L164 52L168 108Z" ${s}/><path d="M136 86L158 67L160 100Z" ${inner}/>`],
    lynx: [`<path d="M66 108L66 48L106 86Z" ${s}/><path d="M66 50L60 34M66 50L68 32" fill="none" stroke="${look.line}" stroke-width="${W}"/>`, `<path d="M124 84L168 44L168 108Z" ${s}/><path d="M168 46L166 28M168 46L176 31" fill="none" stroke="${look.line}" stroke-width="${W}"/><path d="M137 86L161 62L161 100Z" ${inner}/>`],
    folded: [`<path d="M66 106Q70 78 98 88Q84 96 78 114Z" ${s}/>`, `<path d="M136 88Q162 78 170 108Q156 102 150 112Q146 98 136 88Z" ${s}/>`],
  }[look.ear];
  // 머리털이 없으면 귀를 맨머리에 붙인다
  const g = E[back ? 0 : 1];
  return bare && g ? `<g transform="translate(${look.ear === 'flop' ? '-20 -4' : look.ear === 'big' ? '0 12' : '0 9'})">${g}</g>` : g;
}

function body(look, cat) {
  const st = `fill="${look.skin}" stroke="${look.line}" stroke-width="${W}" stroke-linejoin="round"`;
  const far = `fill="${look.far ?? look.skin}" stroke="${look.line}" stroke-width="${W}" stroke-linejoin="round"`;
  const g = 418;
  const leg = (x, top, s) => `<path d="M${x - 11} ${top}Q${x - 8} ${g - 50} ${x - 9} ${g - 13}Q${x - 22} ${g - 12} ${x - 21} ${g}H${x + 11}Q${x + 8} ${g - 50} ${x + 13} ${top}Z" ${s}/>`;
  const tail = {
    up: 'M306 226Q340 206 336 154', curl: 'M306 226Q356 208 350 162Q342 132 318 148', plume: 'M306 228Q354 224 350 156', none: 'M314 238Q326 232 325 222', cat: 'M306 236Q368 238 354 176Q342 142 340 112',
  }[look.tail];
  const t = `<path d="${tail}" fill="none" stroke="${look.line}" stroke-width="${cat ? 17 : 14}" stroke-linecap="round"/><path d="${tail}" fill="none" stroke="${look.skin}" stroke-width="${cat ? 13 : 10}" stroke-linecap="round"/>`;
  const torso = 'M96 160C82 206 80 270 108 304C136 324 206 310 250 302C296 318 336 300 331 252C327 218 300 206 262 207C214 208 176 204 156 160Z';
  const shade = '<path d="M196 226l9 5M228 236l9 5M206 262l9 5M250 262l9 5M284 238l9 5M132 236l9 5M140 276l9 5" stroke="' + look.line + '" stroke-width="1.5" stroke-linecap="round" opacity=".55"/>';
  return { html: `${t}${leg(188, 296, far)}${leg(252, 292, far)}${leg(118, 292, st)}${leg(306, 280, st)}<path d="${torso}" ${st}/>${shade}${neckAndHead(look, cat, st)}` };
}

function neckAndHead(look, cat, st) {
  if (cat) return `<circle cx="116" cy="146" r="50" ${st}/>`;
  const x = 82 - look.snout;
  return `<path d="M88 118Q${x + 18} 124 ${x + 2} 144Q${x - 6} 164 ${x + 16} 170Q${x + 40} 176 100 174Z" ${st}/><circle cx="118" cy="140" r="47" ${st}/>`;
}

function face(look, cat) {
  if (cat) {
    const e = look.eye;
    return `<g transform="translate(2 22)">${look.mask ? `<path d="M62 150Q60 126 82 122Q104 126 102 152Q98 174 82 176Q66 172 62 150Z" fill="${look.mask}" opacity=".92"/>` : ''}
<ellipse cx="70" cy="136" rx="7.5" ry="8.5" fill="${e}" stroke="${INK}" stroke-width="1.6"/><ellipse cx="69" cy="136" rx="2.3" ry="6.6" fill="${INK}"/><ellipse cx="98" cy="136" rx="7.5" ry="8.5" fill="${e}" stroke="${INK}" stroke-width="1.6"/><ellipse cx="97" cy="136" rx="2.3" ry="6.6" fill="${INK}"/>
<path d="M77 152H87L82 158Z" fill="#c9776b" stroke="${INK}" stroke-width="1"/><path d="M82 158Q80 166 73 165M82 158Q84 166 91 165" fill="none" stroke="${look.mask ? '#fff' : INK}" stroke-width="1.7" stroke-linecap="round"/>
<path d="M62 156L36 150M62 161L36 164M104 156L124 151M104 161L124 165" stroke="${look.line}" stroke-width="1.3"/></g>`;
  }
  const x = 82 - look.snout;
  return `<ellipse cx="${x + 5}" cy="146" rx="9.5" ry="8" fill="${INK}"/><path d="M${x + 12} 161Q${x + 26} 168 ${x + 40} 162" fill="none" stroke="${look.line}" stroke-width="1.8" stroke-linecap="round"/>
<circle cx="74" cy="132" r="6.6" fill="${INK}"/><circle cx="72" cy="129.6" r="2.1" fill="#fff"/>${look.beard ? `<path d="M${x + 8} 160Q${x + 6} 196 ${x + 20} 200Q${x + 26} 192 ${x + 30} 202Q${x + 40} 192 ${x + 44} 198Q${x + 52} 180 ${x + 50} 164Z" fill="#d9dcdd" stroke="${look.line}" stroke-width="${W}"/>` : ''}`;
}

// only: 이 말만 글로 적는 작은 그림. marks: { [말 id]: 'yes' | 'no' | 'very' }, own: 주인이 붙인 말, fur: 주인이 고른 털색
export function petSvg(breed, { marks = {}, own = [], open = null, fur = null, title = '', pick = null, only = null } = {}) {
  const look = lookOf(breed.id, fur);
  const cat = breed.kind === 'cat';
  // pick: 물어볼 말을 고르는 그림. 뭉치 크기는 AI가 가장 많이 한 말에 맞추고, 거의 말하지 않은 것은 털 없이 점선만 둔다
  const list = pick ? layout(breed.worry, cat, Math.max(...breed.traits.map((t) => t.n))).map((p) => ({ ...p, ask: undefined })) : layout(breed.traits, cat, breed.asked ? 0.001 : undefined).map((p) => ({ ...p, ask: breed.asked, ...(breed.asked ? { r: p.cap * 0.94 } : {}) }));
  // 고르는 그림은 얼굴이 뭉치보다 먼저 그려지므로, 머리 뭉치가 눈을 가리지 않게 뒤로 물린다
  if (pick) list.slice(0, 2).forEach((p, i) => { if (i) Object.assign(p, cat ? { y: 100, r: Math.min(p.r, 38) } : { x: 138, r: Math.min(p.r, 48) }); if (i || p.r < 60) Object.assign(p, { tx: undefined, ty: undefined, w: undefined }); });
  if (look.ear === 'folded' && list[1] && !pick) Object.assign(list[1], { tx: 114, ty: 124, w: 76 });
  if (look.tail === 'none' && list[4]) Object.assign(list[4], { x: 341, y: 212 });
  const empty = SLOT.slice(list.length).concat(look.tail === 'none' ? [EXTRA[0], SLOT[4], EXTRA[2]] : EXTRA);
  // 뒷다리 사이까지 쓰면 다리 줄에 넷이 서므로 고르게 벌린다
  if (own.length && empty[own.length - 1] === EXTRA[2]) [97, 171].forEach((x, i) => Object.assign(list[5 + i], { x })), Object.assign(list[7], { x: 324 });
  const mine = own.slice(0, empty.length).map((say, i) => ({ id: `own${i}`, say, own: true, x: empty[i].x, y: empty[i].y, r: Math.min(empty[i].cap, list.length ? 33 : 60) }));
  if (!list.length && mine[0]) mine[0].tx = 226;
  if (!list.length && mine[1]) Object.assign(mine[1], cat ? { tx: 122, ty: 121, w: 92, max: 17 } : { tx: 128, ty: 143, w: 84, max: 22 });
  const shape = (p) => {
    const m = marks[p.id];
    // 데려온 뒤의 그림에서 아닌 말은 그리지 않고, 아직 모르는 말은 점선만 둔다
    if (breed.home && m === 'no') return '';
    const rare = m === 'later' || (pick && !pick.includes(p.id) && p.n / p.of < 0.03);
    const cut = m === 'no' || rare;
    const red = pick?.includes(p.id) || m === 'very';
    const mine1 = p.own && list.length > 0;
    const fill = rare ? '#f7f4ee' : cut ? 'none' : mine1 ? '#fff' : red ? '#c8321f' : look.fur;
    const line = cut ? '#55646c' : mine1 ? '#c8321f' : red ? '#7d1a0d' : look.line;
    const on = open === p.id;
    const what = pick ? `${p.say}, AI 답 ${p.n}개에 나온 말${pick.includes(p.id) ? ', 물어볼 말' : ''}` : p.own ? `${safe(p.say)}, 주인이 붙인 말` : `${p.say}, AI 답 ${p.n}개에 나온 말${{ yes: ', 맞는 말', no: ', 깎은 말', very: ', 완전 맞는 말', later: '' }[m] ?? ''}`;
    return `<g data-t="${p.id}" class="tuft"${p.own ? '' : ` role="button" tabindex="0" aria-label="${what}"`}><path d="${outline(p.x, p.y, p.r, look.coat, p.say.length)}" fill="${fill}" stroke="${on ? '#c8321f' : line}" stroke-width="${on ? 4.5 : W}"${cut ? ' stroke-dasharray="5 6" pointer-events="all"' : ''} stroke-linejoin="round"/>${only && p.id !== only ? '' : label(only ? { ...p, max: 44, ask: true } : p, look, { struck: cut && !rare, bare: rare, strong: red, mine: mine1 })}</g>`;
  };
  // 겹치는 차례: 몸통이 맨 아래, 머리가 맨 위. 깎인 자리는 다른 털보다 먼저 그려 글이 묻히지 않게 한다
  const all = [...list, ...mine];
  const headId = (list.length ? list[1] : mine[1])?.id;
  const rank = (p) => (p.id === headId ? 9 : { 0: 0, 3: 1, 2: 2 }[SLOT.findIndex((s) => s.x === p.x && s.y === p.y)] ?? 4);
  const rest = all.filter((p) => p.id !== headId).sort((a, b) => rank(a) - rank(b));
  const head = all.filter((p) => p.id === headId);
  const bare = pick ? true : !head.length || marks[headId] === 'no';
  // 귀가 낮은 품종은 위쪽 빈 곳을 잘라 AI의 문장이 첫 화면에 들어오게 한다
  const top = { flop: 62, none: 60, folded: 62, odd: 50, cat: 46, prick: 42, fold: 54, lynx: 24, big: 20 }[look.ear];
  return `<svg viewBox="0 ${top} 390 ${422 - top}" xmlns="http://www.w3.org/2000/svg" font-family="'Noto Sans KR','Malgun Gothic',sans-serif"${title ? ` role="group" aria-label="${title}"` : ''}>${ears(look, true, bare)}${body(look, cat).html}${bare ? ears(look, false, bare) + face(look, cat) : ''}${rest.map(shape).join('')}${head.map(shape).join('')}${bare ? '' : ears(look, false, bare) + face(look, cat)}</svg>`;
}
