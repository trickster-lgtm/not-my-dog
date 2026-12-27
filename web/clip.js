// 손가락으로 문질러 털을 깎는다. 털 하나가 AI의 말 하나라, 다 문지르면 그 말을 깎은 것이다.
// 단추와 글쇠로 깎는 길은 app.js에 그대로 있고, 여기는 문지르는 손짓과 떨어지는 털만 맡는다.
const NS = 'http://www.w3.org/2000/svg';
const el = (name, attrs, parent) => { const e = document.createElementNS(NS, name); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); parent?.append(e); return e; };
const TOOL = '<g transform="rotate(38) translate(-13 -6)"><rect y="8" width="26" height="62" fill="#1d2a30"/><rect x="8" y="26" width="10" height="16" fill="#c8321f"/><path d="M-3 8V-2h4v6h4v-6h4v6h4v-6h4v6h4v-6h4v6h3V8Z" fill="#9aa7ad" stroke="#1d2a30" stroke-width="1.5"/></g>';
// 이만큼 문지르면 다 깎은 것으로 본다. 덜 문지르고 손을 떼면 털이 다시 붙는다
const ENOUGH = 0.6;

export function clipper(box, { can, cut, calm }) {
  let on = false; let at = null; let last = null; let from = null; let swallow = false; let show = null; let touched = false;
  let bits = []; let running = false; let done = {};
  const svg = () => box.querySelector('svg');
  const point = (x, y) => { const p = new DOMPoint(x, y).matrixTransform(svg().getScreenCTM().inverse()); return [p.x, p.y]; };
  const tuft = (id) => svg()?.querySelector(`.tuft[data-t="${id}"]`);
  const under = (x, y) => document.elementsFromPoint(x, y).map((n) => (box.contains(n) ? n.closest('.tuft') : null)).find((g) => g && can(g.dataset.t));

  // 털 하나에 깎인 자국을 남길 가리개를 씌운다. 자국 밑으로 맨살이 보인다
  function trail(g) {
    const id = `cut-${g.dataset.t}`;
    let path = svg().querySelector(`#${CSS.escape(id)} path`);
    if (!path) {
      const { x, y, width, height } = g.querySelector('path').getBBox();
      const m = el('mask', { id, maskUnits: 'userSpaceOnUse', x: x - 60, y: y - 60, width: width + 120, height: height + 120 }, svg());
      el('rect', { x: x - 60, y: y - 60, width: width + 120, height: height + 120, fill: '#fff' }, m);
      path = el('path', { d: '', fill: 'none', stroke: '#000', 'stroke-width': Math.max(24, width * 0.31), 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, m);
      g.setAttribute('mask', `url(#${id})`);
      // 다른 털에 가려 문지를 수 없는 데는 세지 않는다
      const c = { x: x + width / 2, y: y + height / 2, r: width / 2, w: Math.max(24, width * 0.31) / 2, hit: new Set(), spots: [] };
      const on = svg().getScreenCTM();
      for (let i = -4; i <= 4; i += 1) for (let j = -4; j <= 4; j += 1) {
        if (Math.hypot(i, j) > 4) continue;
        const at = [c.x + (i / 4) * c.r, c.y + (j / 4) * c.r]; const p = new DOMPoint(...at).matrixTransform(on);
        if (under(p.x, p.y) === g) c.spots.push(at);
      }
      done[g.dataset.t] = c;
    }
    return path;
  }
  const rubbed = (c) => c.hit.size / Math.max(6, c.spots.length);
  function rubAt(g, x, y, join) {
    const path = trail(g);
    path.setAttribute('d', `${path.getAttribute('d')}${join ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}${join ? '' : 'h.1'}`);
    const c = done[g.dataset.t];
    c.spots.forEach(([u, v], i) => { if (Math.hypot(u - x, v - y) < c.w) c.hit.add(i); });
    if (!calm && Math.random() < 0.6) spray(g, x, y);
    return rubbed(c);
  }
  function back(id) { const g = tuft(id); g?.removeAttribute('mask'); svg()?.querySelector(`#${CSS.escape(`cut-${id}`)}`)?.remove(); delete done[id]; }
  function tool(x, y) { let c = svg().querySelector('.tool'); if (!c) { c = el('g', { class: 'tool', 'pointer-events': 'none', 'aria-hidden': 'true' }, svg()); c.innerHTML = TOOL; } c.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`); return c; }

  // 잘린 털이 발치로 떨어진다
  function spray(g, x, y) {
    const p = g.querySelector('path'); const r = 4 + Math.random() * 6;
    const e = el('path', { d: `M0 0q${r} ${-r} ${r * 1.4} ${r * 0.3}q${-r * 0.5} ${r} ${-r * 1.4} ${-r * 0.3}Z`, fill: p.getAttribute('fill'), stroke: '#1d2a30', 'stroke-opacity': 0.5, transform: `translate(${x} ${y})`, 'pointer-events': 'none' }, svg());
    bits.push({ e, x, y, vx: (Math.random() - 0.5) * 3, vy: -1 - Math.random() * 2, a: 0, end: 402 + Math.random() * 16, left: 50 });
    if (!running) { running = true; requestAnimationFrame(tick); }
  }
  function tick() {
    for (const b of bits) {
      if (b.y < b.end) { b.vy += 0.32; b.x += b.vx; b.y = Math.min(b.end, b.y + b.vy); b.a += b.vx * 5; b.e.setAttribute('transform', `translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) rotate(${b.a.toFixed(0)})`); } else if ((b.left -= 1) < 0) b.e.remove();
    }
    bits = bits.filter((b) => b.e.isConnected);
    running = bits.length > 0;
    if (running) requestAnimationFrame(tick);
  }

  function stop() { if (show) { show = null; svg()?.querySelector('.tool')?.remove(); svg()?.querySelector('.tip')?.remove(); for (const id of Object.keys(done)) back(id); } }
  function up() {
    setTimeout(() => { swallow = false; }, 50);
    if (!on) return;
    on = false; last = null; svg()?.querySelector('.tool')?.remove();
    for (const [id, c] of Object.entries(done)) if (rubbed(c) < 0.3) back(id);
  }
  // 그림 안 어디서 손을 대도 된다. 밖에서 밀고 들어와도 지나간 털이 깎인다
  box.addEventListener('pointerdown', (e) => {
    stop(); touched = true; swallow = false;
    if (e.button || !svg()?.contains(e.target) || ![...svg().querySelectorAll('.tuft')].some((g) => can(g.dataset.t))) return;
    on = true; from = [e.clientX, e.clientY]; at = null; last = null;
  });
  addEventListener('pointermove', (e) => {
    if (!on) return;
    // 살짝 눌린 것은 문지른 것이 아니다
    if (!at && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 8) return;
    // 깎을 때마다 그림을 새로 그리므로, 손은 그림이 아니라 칸이 잡는다
    if (!at) try { box.setPointerCapture(e.pointerId); } catch { /* 이미 뗀 손 */ }
    swallow = true;
    // 빠르게 문질러도 자국이 끊기지 않게 사이를 메우고, 지나간 털마다 자국을 남긴다
    const [px, py] = at ?? from; const [dx, dy] = [e.clientX - px, e.clientY - py]; at = [e.clientX, e.clientY];
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / svg().getScreenCTM().a / 10));
    for (let i = 1; i <= steps; i += 1) {
      const [cx, cy] = [px + (dx * i) / steps, py + (dy * i) / steps]; const g = under(cx, cy);
      if (!g) { last = null; continue; }
      const id = g.dataset.t; const part = rubAt(g, ...point(cx, cy), last === id); last = id;
      // 하나를 깎은 뒤에도 손을 떼지 않고 다음 털로 갈 수 있다
      if (part >= ENOUGH) { last = null; for (const k of Object.keys(done)) back(k); navigator.vibrate?.(30); cut(id); break; }
    }
    tool(...point(e.clientX, e.clientY));
  });
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);
  // 문지르고 뗀 손은 누른 것으로 치지 않는다
  box.addEventListener('click', (e) => { if (swallow) { e.stopPropagation(); swallow = false; } }, true);
  box.addEventListener('dragstart', (e) => e.preventDefault());

  return {
    fresh() { done = {}; bits = []; show = null; },
    stop,
    // 처음 온 사람에게 바리캉이 털 한 줄을 깎아 보이고, 털은 다시 붙는다
    demo(id) {
      const g = tuft(id);
      // 이미 손을 댄 사람에게는 보이지 않는다
      if (calm || touched || !g) return;
      const b = g.querySelector('path').getBBox(); const [x0, x1, y] = [b.x + b.width * 0.3, b.x + b.width * 0.8, b.y + b.height * 0.7];
      const mine = {}; show = mine; let t0 = null;
      const tip = el('g', { class: 'tip', 'pointer-events': 'none', 'aria-hidden': 'true' }, svg());
      const [tx, ty] = [250, 326];
      el('rect', { x: tx - 62, y: ty, width: 124, height: 32, fill: '#1d2a30' }, tip);
      el('text', { x: tx, y: ty + 22, 'text-anchor': 'middle', 'font-size': 17, 'font-weight': 700, fill: '#fff' }, tip).textContent = '문질러서 깎아';
      const step = (t) => {
        if (show !== mine || !tip.isConnected) return;
        t0 ??= t; const k = Math.min(1, (t - t0) / 1100);
        const x = x0 + (x1 - x0) * k;
        if (k < 1) { rubAt(g, x, y, k > 0.02); tool(x, y); requestAnimationFrame(step); } else setTimeout(() => { if (show === mine) stop(); }, 900);
      };
      requestAnimationFrame(step);
    },
  };
}

// 깎인 말이 털째 떨어져 발치에 잠깐 놓인다. g: 다시 그리기 전에 떠 둔 털
export function drop(svg, g) {
  g.removeAttribute('mask'); g.removeAttribute('role'); g.removeAttribute('tabindex'); g.removeAttribute('data-t'); g.setAttribute('class', 'fell'); g.setAttribute('aria-hidden', 'true');
  g.style.pointerEvents = 'none'; g.style.transformBox = 'fill-box'; g.style.transformOrigin = 'center';
  svg.append(g);
  const b = g.getBBox(); const down = Math.max(12, 417 - b.height * 0.33 - (b.y + b.height / 2));
  g.animate([{ transform: 'none', opacity: 1, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: `translateY(${down}px) rotate(14deg) scale(.62)`, opacity: 1, offset: 0.3 }, { transform: `translateY(${down}px) rotate(14deg) scale(.62)`, opacity: 1, offset: 0.8 }, { transform: `translateY(${down}px) rotate(14deg) scale(.62)`, opacity: 0 }], { duration: 1900 }).onfinish = () => g.remove();
  svg.animate([{ transform: 'none' }, { transform: 'rotate(-1.2deg)' }, { transform: 'rotate(1.2deg)' }, { transform: 'none' }], { duration: 360, delay: 160 });
}

const SHORT = 0.82;
// 새 주에 다시 자란 털. 덜 자란 짧은 털이라 원래보다 조금 작다. 크기에 수의 뜻은 없다. 작은 뭉치는 글자가 밖으로 나가지 않게 덜 줄인다
export function regrow(svg, ids, calm) {
  for (const id of ids) {
    const p = svg.querySelector(`.tuft[data-t="${id}"] path`);
    if (!p) continue;
    p.style.transformBox = 'fill-box'; p.style.transformOrigin = 'center'; p.style.transform = `scale(${Math.min(1, Math.max(SHORT, 46 / (p.getBBox().width / 2)))})`;
    if (!calm) p.parentNode.animate([{ transform: 'scale(.05)' }, { transform: 'scale(1.06)', offset: 0.8 }, { transform: 'none' }], { duration: 1300, easing: 'ease-out' });
    if (!calm) { p.parentNode.style.transformBox = 'fill-box'; p.parentNode.style.transformOrigin = 'center'; }
  }
}
