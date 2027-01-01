// Knowledge base: search over everything, filters of the lists, the page of one monster or item (?id=).
(() => {
  const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
  const ver = document.currentScript.dataset.ver;
  let load; const data = () => load ||= fetch("/db/data.json?v=" + ver).then(r => { if (!r.ok) throw r.status; return r.json(); }).catch(x => { load = null; throw x; });
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const num = v => String(v).replace(/\B(?=(\d{3})+$)/g, ",");
  const pct = v => (v >= 10 ? v.toFixed(0) : v >= 1 ? v.toFixed(1) : v >= .1 ? v.toFixed(2) : v >= .01 ? v.toFixed(3) : v.toFixed(4)) + "%";
  const a = (kind, id, name) => `<a href="/db/${kind}/?id=${id}">${esc(name)}</a>`;
  const plain = s => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

  // ---- search
  const box = $("#find"), hits = $("#hits"); let index, at = -1;
  const close = () => { hits.hidden = true; at = -1; box.setAttribute("aria-expanded", "false"); box.removeAttribute("aria-activedescendant"); };
  const all = d => index ||= [
    ...Object.entries(d.m).map(([i, m]) => ({ n: m.n, u: "/db/monsters/?id=" + i, t: `monster, level ${m.l}` })),
    ...Object.entries(d.i).map(([i, t]) => ({ n: t.n, u: "/db/items/?id=" + i, t: t.k.toLowerCase() + (t.c ? ", " + t.c : "") })),
    ...Object.entries(d.q).map(([i, q]) => ({ n: q[0], u: "/db/quests/#q" + i, t: "quest" + (q[1] ? `, level ${q[1]}` : "") })),
    ...Object.entries(d.l).map(([i, l]) => ({ n: l[0], u: "/db/locations/#" + i, t: "location" + (l[1] ? `, level ${l[1]}–${l[2]}` : "") })),
    ...Object.entries(d.c).map(([i, c]) => ({ n: c[0], u: "/db/classes/" + i, t: "class, " + c[1] })),
    ...Object.entries(d.s).map(([i, s]) => ({ n: s[0], u: "/db/skills/?id=" + i, t: s[1].toLowerCase() + " skill" }))].map(x => ({ ...x, k: plain(x.n) }));
  async function search() {
    const q = plain(box.value); if (q.length < 2) { if (/[^\x00-\x7f]/.test(box.value)) return show("Type the English name, as in the game."); return close(); }
    let list; try { list = all(await data()); } catch { return show("The database did not load. Refresh the page."); }
    if (q !== plain(box.value)) return;
    const w = q.split(" "), rank = x => x.k === q ? 0 : x.k.startsWith(q) ? 1 : (" " + x.k).includes(" " + q) ? 2 : 3;
    const got = list.filter(x => w.every(y => x.k.includes(y))).sort((x, y) => rank(x) - rank(y) || x.k.length - y.k.length).slice(0, 30);
    if (!got.length) return show("Nothing found. Check the spelling.");
    hits.innerHTML = got.map((x, i) => `<li role="option" id="hit${i}" aria-selected="false"><a href="${x.u}" tabindex="-1"><b>${esc(x.n)}</b><span>${esc(x.t)}</span></a></li>`).join("");
    hits.hidden = false; at = -1; box.setAttribute("aria-expanded", "true");
  }
  function show(text) { hits.innerHTML = `<li class="none">${text}</li>`; hits.hidden = false; at = -1; box.setAttribute("aria-expanded", "true"); }
  function pick(i) { const o = $$("[role=option]", hits); if (!o.length) return; at = (i + o.length) % o.length; o.forEach((x, k) => x.setAttribute("aria-selected", k === at)); o[at].scrollIntoView({ block: "nearest" }); box.setAttribute("aria-activedescendant", o[at].id); }
  box.addEventListener("input", search); box.addEventListener("focus", () => box.value && search());
  box.addEventListener("keydown", e => { if (e.key === "ArrowDown") { e.preventDefault(); pick(at + 1); } else if (e.key === "ArrowUp") { e.preventDefault(); pick(at < 0 ? -1 : at - 1); } else if (e.key === "Escape") close(); });
  box.form.addEventListener("submit", async e => { e.preventDefault(); await search(); const o = $$("#hits a"); if (o.length) { const u = o[Math.max(0, at)]; close(); u.click(); } });
  document.addEventListener("click", e => e.target.closest(".find") && !e.target.closest("#hits a") || close());

  // ---- lists
  $$(".sort").forEach(sortable);
  function sortable(t) {
    $$("thead th", t).forEach((h, c) => {
      const b = document.createElement("button"); b.type = "button"; b.append(...h.childNodes); h.append(b);
      b.onclick = () => {
        const up = h.getAttribute("aria-sort") !== "ascending", key = r => { const x = r.cells[c]; return x.dataset.v ?? x.textContent.trim(); };
        $$("th", h.parentNode).forEach(x => x.removeAttribute("aria-sort")); h.setAttribute("aria-sort", up ? "ascending" : "descending");
        t.tBodies[0].append(...[...t.tBodies[0].rows].sort((x, y) => key(x).localeCompare(key(y), "en", { numeric: true }) * (up ? 1 : -1)));
      };
    });
  }
  const sift = $(".list .sift, .db > .sift"); let filtered;
  if (sift) {
    const rows = $$(".list tbody tr, .quests details"), quests = !!$(".quests"), f = sift.elements;
    const run = () => {
      const from = +f.from?.value || 0, to = +f.to?.value || 999, g = f.g.value, c = f.c?.value ?? "*", r = f.r?.value; let n = 0;
      const seen = new Set; rows.forEach(x => { const d = x.dataset, ok = (!f.at?.value || d.l && +d.l <= +f.at.value + 3 && +d.h >= +f.at.value - 3) && (!d.l || +d.l >= from && +d.l <= to) && (!g || d.g === g) && (c === "*" || d.c === c) && (!r || !d.r || d.r.split(" ").includes(r)); x.hidden = !ok; n += ok; if (ok) seen.add(x.id); });
      filtered?.(seen);
      $("output", sift).textContent = n ? (n < rows.length ? `Showing ${n} of ${rows.length}` : "") : "Nothing matches. Loosen the filter.";
    };
    sift.addEventListener("input", run); sift.addEventListener("submit", e => e.preventDefault()); run();
    if (quests) { const open = () => { const q = location.hash && document.getElementById(location.hash.slice(1)); if (q && q.matches("details")) { q.hidden = false; q.open = true; q.scrollIntoView({ behavior: "instant" }); } }; addEventListener("hashchange", open); open(); addEventListener("load", () => requestAnimationFrame(open)); document.fonts?.ready.then(open); }
  }

  // ---- the map of the locations: the filter below works on it too
  const world = $("#map");
  if (world) {
    const side = $("aside", world), row = id => document.getElementById(id);
    const marks = $$(".quests details").map(r => ({ id: r.id, name: $("h2", r).textContent, note: r.dataset.l ? $("summary span", r).textContent : "", kind: r.dataset.g, x: +r.dataset.x, y: +r.dataset.y }));
    const pick = m => { marks.forEach(k => k.on = k === m); map.draw(); side.hidden = !m; if (!m) return; const r = row(m.id); $("h2", side).textContent = m.name; $(".sub", side).textContent = $("summary span:last-child", r).textContent + (m.note ? ", level " + m.note : ""); $("div", side).innerHTML = $("dl", r).outerHTML; side.scrollTop = 0; map.show(m); };
    const map = worldMap(world, { marks, open: pick });
    map.all();
    $(".shut", side).onclick = () => pick(null);
    filtered = seen => { marks.forEach(m => m.off = !seen.has(m.id)); map.draw(); }; sift.dispatchEvent(new Event("input"));
    $$(".show").forEach(b => b.onclick = () => { const m = marks.find(k => k.id === b.closest("details").id); m.off = false; pick(m); map.go(m, Math.max(map.scale, .7)); world.scrollIntoView({ block: "center" }); });
    const loc = $(".loc"); let me;
    loc.addEventListener("submit", e => { e.preventDefault(); const n = loc.elements.xy.value.match(/-?\d+/g)?.map(Number) || [], out = $("output", loc);
      if (n.length < 2 || n[0] < -131072 || n[0] > 196608 || n[1] < -262144 || n[1] > 262144) return out.textContent = "Enter two numbers, x and y, for example -84318, 244579.";
      if (me) map.drop(me); me = map.add({ x: n[0], y: n[1], name: "You are here" }); const near = marks.map(m => [Math.hypot(m.x - n[0], m.y - n[1]), m]).sort((a, b) => a[0] - b[0])[0][1]; out.textContent = "Nearest place: " + near.name; });
  }

  // ---- one monster or item
  const card = $(".card"), id = new URLSearchParams(location.search).get("id");
  // The page of a class is ready in the html. Older links to it end with ?id=name or #name.
  if (card?.dataset.id) { document.documentElement.classList.remove("one"); learn(card.dataset.id); }
  else if (location.pathname === "/db/classes/") data().then(d => { const k = id || location.hash.slice(1); if (d.c[k]) location.replace("/db/classes/" + k); });
  if (card && id && card.dataset.kind !== "c") data().then(async d => {
    const kind = card.dataset.kind;
    if (kind === "s") d = { ...d, s: await fetch("/db/skills.json?v=" + ver).then(r => { if (!r.ok) throw r.status; return r.json(); }) };
    const x = d[kind][id];
    const back = `<a class="back" href="./">${{ m: "All monsters", i: "All items", s: "All skills" }[kind]}</a>`;
    if (!x) { document.head.insertAdjacentHTML("beforeend", '<meta name="robots" content="noindex">'); card.innerHTML = back + "<h1>There is no such entry</h1><p>Try the search at the top of the page.</p>"; return; }
    document.title = x.n + { m: `, level ${x.l}: drop and spoil`, i: ": where to get", s: ": levels, MP, classes" }[kind] + " | Lineage 2 C1, L2Fan";
    $("meta[name=description]").content = (kind === "m" ? `${x.n}, level ${x.l} monster of Lineage 2 C1: ${x.d.length} items in drop, ${x.o.length} in spoil, HP, EXP and where it lives. ` : kind === "s" ? `${x.n}, ${x.k.toLowerCase()} skill of Lineage 2 C1: effect, MP and SP on every level and who learns it. ` : `${x.n} in Lineage 2 C1: who drops it, where to buy it and how to craft it. `) + "Rates x3 of L2Fan.";
    card.innerHTML = back + (kind === "m" ? monster(d, x) : kind === "s" ? skill(d, x) : item(d, x, id)); $$(".sort", card).forEach(sortable);
    const world = $(".world", card);
    if (world) {
      const slug = s => Object.keys(d.l).find(k => d.l[k][0] === s);
      // A dungeon may lie under the sea at the edge of the world: then its entrance is shown.
      const pins = x.p.map(p => { const l = d.l[slug(p[0])], far = !p[3] || l && Math.hypot(p[3] - l[3], p[4] - l[4]) > 60000; return { x: far ? l[3] : p[3], y: far ? l[4] : p[4], name: p[0], note: x.b === 2 || x.f ? "" : "×" + p[2] }; });
      worldMap(world, { pins }).fit(pins);
    }
  }).catch(() => { card.innerHTML = '<h1>The database did not load</h1><p>Refresh the page.</p>'; });

  const facts = l => `<dl class="facts">${l.filter(x => x[1] != null && x[1] !== "").map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>`;
  const table = (heads, rows, cls = "") => `<div class="wide"><table class="${cls}"><thead><tr>${heads.map(h => h[0] === "~" ? `<th scope="col" class="far">${h.slice(1)}</th>` : h[0] === "#" ? `<th scope="col" class="num">${h.slice(1)}</th>` : `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table></div>`;
  const many = (a, b) => b > 1 ? (a < b ? `${num(a)}–${num(b)}` : num(b)) : "1";
  const time = s => s >= 3600 ? `${+(s / 3600).toFixed(1)} h` : s >= 120 ? `${+(s / 60).toFixed(1)} min` : `${s} s`;
  const slug = s => s.toLowerCase().replace(/'/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const spot = p => `<a href="/db/locations/#${slug(p[0])}">${esc(p[0])}</a>` + (p[1] ? ", " + p[1] : "");
  const quests = (d, l) => `<ul>${l.map(q => `<li><a href="/db/quests/#q${q}">${esc(d.q[q][0])}</a>${d.q[q][1] ? `, level ${d.q[q][1]}` : ""}</li>`).join("")}</ul>`;

  function monster(d, m) {
    const roams = m.b === 2 || m.f; // One of the places at a time: numbers added up over the places would mislead.
    const goods = l => l.length ? table(["Item", "#Amount", "#Chance"], l.map(([i, a1, b1, c]) => `<tr><th scope="row">${a("items", i, d.i[i].n)}</th><td class="num">${many(a1, b1)}</td><td class="num">${pct(c)}</td></tr>`)) : "<p>Nothing.</p>";
    return `<h1>${esc(m.n)}</h1><p class="sub">${["Monster", "Epic boss", "Boss of the open world"][m.b]}, level ${m.l}${m.b ? "" : m.g ? ", aggressive" : ", does not attack first"}</p>`
      + facts([["HP", num(m.h)], ["EXP", num(m.e)], ["SP", num(m.s)], ["P. Atk. / M. Atk.", m.a[0] + " / " + m.a[1]], ["P. Def. / M. Def.", m.a[2] + " / " + m.a[3]], ["Resists", m.t?.[0]], ["Weak to", m.t?.[1]], ["Respawn", m.w ? [...new Set(m.w.map(s => s / 3600))].join("–") + " h" : m.r ? time(m.r) : null], ["Belongs to", m.f ? a("monsters", m.f, d.m[m.f].n) : null]])
      + `<h2>Drop</h2>${goods(m.d)}<h2>Spoil</h2>${goods(m.o)}<h2>Where it lives</h2>` + (m.b === 2 && m.p.length + (m.p[0]?.[2] > 1) > 1 ? "<p>Usually there is only one in the world, at one of these places.</p>" : m.f ? "<p>Comes together with its boss, at one of these places.</p>" : "")
      + (m.p.length ? '<div class="world"></div>' + table(["Place", ...roams ? [] : ["#How many"], "#Coordinates"], m.p.slice(0, 12).map(p => `<tr><th scope="row">${spot(p)}</th>${roams ? "" : `<td class="num">${p[2]}</td>`}<td class="num">${p[3] ? p[3] + ", " + p[4] : ""}</td></tr>`)) + "<p>The <code>/loc</code> command shows your own coordinates in the game.</p>" : "<p>Appears only during a quest.</p>")
      + (m.q ? `<h2>Needed for quests</h2>${quests(d, m.q)}` : "");
  }

  const icon = n => `<i class="ico" style="--n:${n}"></i>`, line = (d, id) => id ? [...line(d, d.c[id][3]), id] : [];
  // Several levels of a skill learned at once are one row; numbers that differ stand side by side: Power 615 / 654 / 694.
  const beside = l => { const p = l.map(t => t.split(/(\d+(?:\.\d+)?)/)); return p.every(x => x.length === p[0].length && x.every((v, i) => i % 2 || v === p[0][i])) ? p[0].map((v, i) => i % 2 && new Set(p.map(x => x[i])).size > 1 ? `<b>${p.map(x => x[i]).join(" / ")}</b>` : esc(v)).join("") : esc(l[l.length - 1]); };
  function learn(id) {
    const form = $(".sift", card).elements, out = $(".learn", card); let d;
    const run = async () => {
      d ||= { ...await data(), k: await fetch("/db/skills.json?v=" + ver).then(r => r.json()) };
      const from = form.all?.checked ? line(d, id) : [id], by = {};
      Object.entries(d.k).forEach(([i, s]) => { if (!form.g.value || s.k === form.g.value) s.c.forEach(([k, l]) => { if (from.includes(k)) l.forEach(g => (by[g[2]] ||= []).push([i, s, g])); }); });
      const levels = Object.keys(by).map(Number).sort((x, y) => x - y);
      out.innerHTML = levels.length ? `<nav class="jump" aria-label="Character level"><span>Level</span>${levels.map(l => `<a href="#level-${l}">${l}</a>`).join("")}</nav>` + levels.map(l => {
        const list = by[l].sort((x, y) => x[1].n.localeCompare(y[1].n) || x[2][0] - y[2][0]), sp = list.reduce((n, x) => n + x[2][3], 0);
        return `<section id="level-${l}"><h2>Level ${l}${sp ? `<small>${num(sp)} SP for all</small>` : ""}</h2><ul>${list.map(([i, s, g]) => {
          const rows = Object.entries(s.l).filter(([n]) => +n >= g[0] && +n <= g[1]).map(x => x[1]), cost = (c, name) => rows.some(r => r[c]) ? `<span><b>${[...new Set(rows.map(r => r[c]))].join(" / ")}</b> ${name}</span>` : "";
          return `<li>${icon(s.p)}<div><h3><a href="/db/skills/?id=${i}">${esc(s.n)}</a> <span>${g[0] === g[1] ? g[0] : g[0] + "–" + g[1]}</span></h3><p>${beside(rows.map(r => r[0]))}</p>${g[4].length ? `<p class="book">Needs ${g[4].map(b => d.i[b] ? a("items", b, d.i[b].n) : esc(b)).join(", ")}</p>` : ""}</div><div class="cost"><span>${s.k}</span>${cost(1, "MP")}${cost(2, "HP")}<span>${g[3] ? `<b>${num(g[3])}</b> SP` : "no SP"}</span></div></li>`; }).join("")}</ul></section>`; }).join("") : "<p>This class learns no skills of this type.</p>";
    };
    $(".sift", card).addEventListener("input", run); $(".sift", card).addEventListener("submit", e => e.preventDefault());
    if (form.g.value || form.all?.checked) run();
  }

  function skill(d, s) {
    const rows = Object.entries(s.l), one = k => new Set(rows.map(([, r]) => r[k])).size === 1, last = rows[rows.length - 1][1], sec = v => v ? time(v) : null;
    // What does not change from level to level stands above, the rest in the table.
    const cols = [[1, "MP", num], [2, "HP", num], [3, "Cast time", time], [4, "Reuse", time], [5, "Range", num], [6, "Lasts", time]].filter(c => rows.some(([, r]) => r[c[0]])), loose = cols.filter(c => !one(c[0]));
    const same = one(0);
    return `<h1>${icon(s.p)}${esc(s.n)}</h1><p class="sub">${s.k} skill</p><p>${esc(last[0])}</p>` + (same ? "" : `<p>This is the text for level ${rows[rows.length - 1][0]}.</p>`)
      + facts(cols.filter(c => one(c[0])).map(c => [c[1], c[2](last[c[0]])]))
      + "<h2>Who learns it</h2>" + table(["Class", "#Skill level", "#Your level", "#SP", "~Book"], s.c.flatMap(([k, l]) => l.map(g => `<tr><th scope="row"><a href="/db/classes/${k}">${esc(d.c[k][0])}</a></th><td class="num">${g[0] === g[1] ? g[0] : g[0] + "–" + g[1]}</td><td class="num">${g[2]}</td><td class="num">${num(g[3])}</td><td class="far">${g[4].map(b => d.i[b] ? a("items", b, d.i[b].n) : esc(b)).join(", ")}</td></tr>`)), "sort")
      + (rows.length > 1 && (loose.length || !same) ? "<h2>Levels</h2>" + table(["Level", ...same ? [] : ["Effect"], ...loose.map(c => "#" + c[1])], rows.map(([l, r]) => `<tr><th scope="row">${l}</th>${same ? "" : `<td>${esc(r[0])}</td>`}${loose.map(c => `<td class="num">${r[c[0]] ? c[2](r[c[0]]) : "–"}</td>`).join("")}</tr>`)) : "");
  }

  function item(d, t, id) {
    const from = { d: [], o: [] };
    for (const [i, m] of Object.entries(d.m)) for (const k of ["d", "o"]) for (const x of m[k]) if (x[0] == id) from[k].push([i, m, x]);
    const mobs = l => table(["Monster", "#Level", "#Amount", "#Chance", "~Where it lives"], l.sort((x, y) => y[2][3] - x[2][3] || x[1].l - y[1].l).map(([i, m, x]) => `<tr><th scope="row">${a("monsters", i, m.n)}${m.b ? "<em>boss</em>" : ""}</th><td class="num">${m.l}</td><td class="num">${many(x[1], x[2])}</td><td class="num" data-v="${x[3].toFixed(4)}">${pct(x[3])}</td><td class="far">${m.p.length ? spot(m.p[0]) : "during a quest"}</td></tr>`), "sort");
    const list = l => l.map(([i, c]) => `${d.i[i] ? a("items", i, d.i[i].n) : i} ×${num(c)}`).join(", ");
    let h = `<h1>${esc(t.n)}</h1><p class="sub">${esc(t.k)}${t.c ? ", grade " + t.c : ""}</p>` + facts([...(t.s || []), ["Weight", t.w && num(t.w)], ["Base price", t.p && num(t.p) + " adena"]]), any = false;
    const part = (title, body) => { h += `<h2>${title}</h2>${body}`; any = true; };
    if (from.d.length) part("Dropped by", mobs(from.d));
    if (from.o.length) part("Spoiled from", mobs(from.o));
    if (t.b) part("Sold by", `<ul>${Object.entries(t.b.reduce((o, [n, p]) => ((o[p] ||= []).push(n), o), {})).map(([p, n]) => `<li><span>${esc(p)}: ${esc(n.join(", "))}</span></li>`).join("")}</ul>`);
    if (t.x) part("Exchange", `<ul>${t.x.map(([c, give, who]) => `<li>${c > 1 ? "×" + num(c) + " for " : "For "}${list(give)}, at <span>${esc([...new Set(who.map(w => w.join(", ")))].join("; "))}</span></li>`).join("")}</ul>`);
    if (t.r) part("Crafting", t.r.map(([r, lv, ok, c, ing, dw]) => `<p>${a("items", r, d.i[r].n)}, ${dw ? "dwarven craft" : "common craft"} level ${lv}, success ${ok}%${c > 1 ? ", makes ×" + num(c) : ""}.</p>` + table(["Material", "#Amount"], ing.map(([i, n]) => `<tr><th scope="row">${d.i[i] ? a("items", i, d.i[i].n) : i}</th><td class="num">${num(n)}</td></tr>`))).join(""));
    const makes = Object.entries(d.i).filter(([, y]) => y.r?.some(r => r[0] == id));
    if (makes.length) part("This recipe makes", `<ul>${makes.map(([i, y]) => `<li>${a("items", i, y.n)}</li>`).join("")}</ul>`);
    if (t.t) part("Armor set", t.t.map(([n, parts, bonus]) => `<p><b>${esc(n)}</b>: ${parts.map(i => d.i[i] ? a("items", i, d.i[i].n) : i).join(", ")}. Bonus: <span>${esc(bonus)}</span>.</p>`).join(""));
    if (t.q) part("Quest reward", quests(d, t.q));
    if (t.u) h += `<h2>Used to craft</h2><ul>${t.u.map(i => `<li>${a("items", i, d.i[i].n)}</li>`).join("")}</ul>`;
    return h + (any ? "" : "<h2>Where to get</h2><p>From crystallizing weapons, armor and jewelry of the same grade.</p>");
  }
})();
