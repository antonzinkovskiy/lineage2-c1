// The maps of the game client, Aden and Elmore: drag, wheel, two fingers, buttons, keys. Pictures: scripts/world_map.py.
// worldMap(box, { marks: [{ x, y, name, note, kind, id }], pins: [{ x, y, name, note }], open(mark) })
window.worldMap = (box, { marks = [], pins = [], open }) => {
  const U = 262144 / 1312, MAPS = { aden: { x: -131072, y: -32768, w: 1642, h: 1476, name: "Aden" }, elmore: { x: -65536, y: -262144, w: 1312, h: 984, name: "Elmore" } };
  const PRINTED = /^(Dark Elf Village|School of Dark Arts|Swampland|Elven (Village|Fortress)|Altar of Rites|Orc (Barracks|Village)|Gludin|Gludio|Dion|Giran( Harbor)?|Oren|Aden|Hunters Village|Ivory Tower|Ruins of (Agony|Despair)|Ant Nest|Forgotten Temple|Execution Ground|Abandoned Camp|Death Pass|Dragon Valley|Sea of Spores|Floran Village|Anghel Waterfall|Talking Island Village|Obelisk of Victory|Dwarven Village)$/; // names the picture has itself
  let map = MAPS.aden; const mapOf = p => p.y < -49152 ? MAPS.elmore : MAPS.aden;
  const el = (tag, cls, html = "") => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const view = el("div", "view"), layer = el("div", "marks"), tools = el("div", "tools", '<button type="button" aria-label="Zoom in">+</button><button type="button" aria-label="Zoom out">−</button><button type="button" aria-label="Show the whole world" class="whole">Whole</button><button type="button" class="other"></button>'), where = el("output", "where");
  view.tabIndex = 0; view.setAttribute("role", "group"); view.setAttribute("aria-label", "World map. Arrow keys move it, plus and minus zoom.");
  const img = {}; for (const k in MAPS) { const i = MAPS[k].img = el("img"); i.alt = ""; i.draggable = false; i.width = MAPS[k].w; i.height = MAPS[k].h; img[k] = i; }
  view.append(img.aden, img.elmore, layer); box.append(view, tools, where);
  let s = .3, x = 0, y = 0, queued = false; // scale and the corner of the picture on the screen
  const px = p => { const m = mapOf(p); return [(p.x - m.x) / U, (p.y - m.y) / U]; }, least = () => Math.min(view.clientWidth / map.w, view.clientHeight / map.h);
  function turn(m) { if (map !== m || !m.img.src) { map = m; m.img.src ||= `/db/${m.name.toLowerCase()}.webp`; for (const k in MAPS) MAPS[k].img.hidden = MAPS[k] !== m; tools.lastChild.textContent = m === MAPS.aden ? "Elmore" : "Aden"; tools.lastChild.setAttribute("aria-label", "Show the map of " + tools.lastChild.textContent); } }
  const nodes = [...marks.map(m => {
    const a = el("a", "mark " + m.kind, `<i></i><span>${esc(m.name)}<small>${esc(m.note)}</small></span>`); a.href = "/db/locations/#" + m.id; a.draggable = false;
    a.onclick = e => { if (moved) return e.preventDefault(); if (open) { e.preventDefault(); open(m); } }; a.onfocus = () => { if (a.matches(":focus-visible")) go(m); }; return Object.assign(m, { a, at: px(m) });
  }), ...pins.map(m => Object.assign(m, { a: el("div", "pin", `<i></i><span>${esc(m.name)}<small>${esc(m.note)}</small></span>`), at: px(m) }))];
  layer.append(...nodes.map(m => m.a));
  // What an open panel covers: on the left, on a phone at the bottom.
  const cover = () => { const a = box.querySelector("aside"); return !a || a.hidden ? [0, 0] : a.offsetWidth > view.clientWidth * .7 ? [0, a.offsetHeight] : [a.offsetWidth + 10, 0]; };
  function draw() {
    queued = false; const w = view.clientWidth, h = view.clientHeight; if (!w) return;
    s = Math.min(3, Math.max(least(), s));
    const [cl, cb] = cover(), hold = (v, size, a, b) => size <= b - a ? (a + b - size) / 2 : Math.min(a, Math.max(b - size, v)); // no empty space beside the map
    x = hold(x, map.w * s, cl, w); y = hold(y, map.h * s, 0, h - cb);
    map.img.style.transform = `translate(${x}px,${y}px) scale(${s})`;
    // Names that would lie over each other wait for a closer look: the chosen place first, then towns, dungeons, the rest.
    const taken = [[w - tools.offsetWidth - 14, 0, w, tools.offsetHeight + 14]], dots = [], rank = m => m.on ? 0 : !m.kind ? 1 : { town: 2, dungeon: 3, field: 4 }[m.kind];
    const order = [...nodes].sort((a, b) => rank(a) - rank(b));
    for (const m of order) if (!m.off && mapOf(m) === map) dots.push([x + m.at[0] * s, y + m.at[1] * s, m]);
    for (const m of order) {
      const l = x + m.at[0] * s, t = y + m.at[1] * s, out = l < -20 || t < -20 || l > w + 20 || t > h + 20 || m.off || mapOf(m) !== map;
      m.a.hidden = !!out; if (out) continue;
      m.a.style.transform = `translate(${l}px,${t}px)`;
      const width = m.width ||= m.a.lastChild.offsetWidth, box = left => left ? [l - 14 - width, t - 13, l + 9, t + 13] : [l - 9, t - 13, l + 14 + width, t + 13], hits = (r, q) => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1];
      const clear = r => !taken.some(q => hits(r, q)), clean = r => clear(r) && r[0] > 0 && r[2] < w && !dots.some(([a, b, o]) => o !== m && hits(r, [a - 6, b - 5, a + 6, b + 5]));
      const sides = l + 14 + width > w ? [true, false] : [false, true]; // the name stands where it covers nothing; a town may cover a dot
      let left = sides.find(q => clean(box(q))); if (left === undefined && (m.kind === "town" || !m.kind)) left = sides.find(q => clear(box(q))); if (!m.on && s > .8 && PRINTED.test(m.name)) left = undefined; if (left === undefined && m.on) left = sides[0];
      m.a.classList.toggle("bare", left === undefined); m.a.classList.toggle("left", !!left); m.a.classList.toggle("on", !!m.on); if (left !== undefined) taken.push(box(left));
    }
  }
  const later = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
  function zoom(k, cx = view.clientWidth / 2, cy = view.clientHeight / 2) { const n = Math.min(3, Math.max(least(), s * k)); x = cx - (cx - x) * n / s; y = cy - (cy - y) * n / s; s = n; later(); }
  function go(p, scale) { turn(mapOf(p)); if (scale) s = scale; const [a, b] = px(p), [cl, cb] = cover(); x = (view.clientWidth + cl) / 2 - a * s; y = (view.clientHeight - cb) / 2 - b * s; later(); }
  function show(p) { const [a, b] = px(p), [cl, cb] = cover(); if (x + a * s < cl + 20 || y + b * s > view.clientHeight - cb - 20) go(p); else later(); }
  function fit(list) { const m = mapOf(list[0]); turn(m); const a = list.filter(p => mapOf(p) === m).map(px), l = Math.min(...a.map(p => p[0])), r = Math.max(...a.map(p => p[0])), t = Math.min(...a.map(p => p[1])), b = Math.max(...a.map(p => p[1])); s = Math.min(1, view.clientWidth / (r - l + 260), view.clientHeight / (b - t + 160)); x = view.clientWidth / 2 - (l + r) / 2 * s; y = view.clientHeight / 2 - (t + b) / 2 * s; later(); }
  function all(m) { turn(m); s = Math.max(view.clientWidth / m.w, view.clientHeight / m.h); x = (view.clientWidth - m.w * s) / 2; y = (view.clientHeight - m.h * s) / 2; later(); }
  // ---- hands
  const down = new Map(); let moved = false, far = 0;
  const place = e => { const b = view.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  view.addEventListener("pointerdown", e => { if (e.button) return; if (!down.size) { moved = false; far = 0; } down.set(e.pointerId, place(e)); });
  addEventListener("pointermove", e => {
    if (e.target.closest?.(".view") === view) { const [a, b] = place(e); where.textContent = `${Math.round((a - x) / s * U + map.x)}, ${Math.round((b - y) / s * U + map.y)}`; }
    const old = down.get(e.pointerId); if (!old) return;
    const now = place(e), other = [...down].find(([i]) => i !== e.pointerId)?.[1];
    if (other) { const d = p => Math.hypot(p[0] - other[0], p[1] - other[1]) || 1; zoom(d(now) / d(old), (now[0] + other[0]) / 2, (now[1] + other[1]) / 2); moved = true; }
    x += (now[0] - old[0]) / down.size; y += (now[1] - old[1]) / down.size; far += Math.hypot(now[0] - old[0], now[1] - old[1]); if (far > 6) moved = true;
    down.set(e.pointerId, now); view.classList.toggle("drag", moved); later();
  });
  const up = e => { down.delete(e.pointerId); if (!down.size) view.classList.remove("drag"); }; addEventListener("pointerup", up); addEventListener("pointercancel", up);
  view.addEventListener("wheel", e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * (e.deltaMode ? .05 : .0016)), ...place(e)); }, { passive: false });
  view.addEventListener("dblclick", e => zoom(2, ...place(e)));
  view.addEventListener("keydown", e => { const k = { ArrowLeft: [80, 0], ArrowRight: [-80, 0], ArrowUp: [0, 80], ArrowDown: [0, -80] }[e.key]; if (k) { x += k[0]; y += k[1]; later(); } else if (e.key === "+" || e.key === "=") zoom(1.5); else if (e.key === "-") zoom(1 / 1.5); else return; e.preventDefault(); });
  const [plus, minus, whole, other] = tools.children; other.onclick = () => all(map === MAPS.aden ? MAPS.elmore : MAPS.aden); plus.onclick = () => zoom(1.5); minus.onclick = () => zoom(1 / 1.5); whole.onclick = () => { s = 0; later(); };
  new ResizeObserver(later).observe(view); document.fonts?.ready.then(() => { nodes.forEach(m => m.width = 0); later(); });
  return { go, show, fit, all: () => all(MAPS.aden), draw: later, add(p) { const m = Object.assign(p, { a: el("div", "pin me", `<i></i><span>${esc(p.name)}</span>`), at: px(p), on: true }); nodes.push(m); layer.append(m.a); go(m, 1); return m; }, drop(m) { m.a.remove(); nodes.splice(nodes.indexOf(m), 1); later(); }, get scale() { return s; } };
};
