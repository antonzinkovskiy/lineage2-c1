// Knowledge base of High Five: search, lists and the page of one thing (?id=). Data: tools/site/data.py, made by tools/site/build.py.
(() => {
  const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
  const B = "/h5/db/", ver = document.currentScript.dataset.ver, got = {};
  const get = f => got[f] ||= fetch(B + "data/" + f + ".json?v=" + ver).then(r => { if (!r.ok) throw r.status; return r.json(); }).catch(x => { delete got[f]; throw x; });
  const names = () => get("names");
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const num = v => String(v).replace(/\B(?=(\d{3})+$)/g, ",");
  const pct = v => (v >= 10 ? +v.toFixed(1) : v >= 1 ? v.toFixed(1) : v >= .1 ? v.toFixed(2) : v >= .01 ? v.toFixed(3) : v >= .0001 ? v.toFixed(4) : v.toFixed(6)) + "%";
  const plain = s => s.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, " ").trim(), slug = s => plain(s).replace(/ /g, "-");
  const time = s => s >= 3600 ? `${+(s / 3600).toFixed(1)} h` : s >= 120 ? `${+(s / 60).toFixed(1)} min` : `${s} s`;
  const many = (a, b) => b > 1 ? (a < b ? `${num(a)}–${num(b)}` : num(b)) : "1";
  const icon = n => n == null || n < 0 ? "" : `<i class="ico" style="background-image:url(${B}icons/${n >> 8}.webp);background-position:${-32 * (n & 15)}px ${-32 * (n >> 4 & 15)}px"></i>`;
  let N; // names.json
  const item = (i, c) => N.i[i] ? `<a class="it" href="${B}items/?id=${i}">${icon(N.i[i][4])}${esc(N.i[i][0])}</a>${c > 1 ? " ×" + num(c) : ""}` : esc(N.x[i] || i) + (c > 1 ? " ×" + num(c) : "");
  const mob = i => `<a href="${B}monsters/?id=${i}">${esc(N.m[i][0])}</a>${N.m[i][2] ? `<em>${N.m[i][2] === 1 ? "epic" : "raid"} boss</em>` : ""}`;
  const spot = p => `<a href="${B}locations/#${slug(p[0])}">${esc(p[0])}</a>` + (p[1] ? ", " + p[1] : "");
  const quest = q => `<li><a href="${B}quests/#q${q}">${esc(N.q[q][0])}</a>${N.q[q][1] ? `, level ${N.q[q][1]}` : ""}</li>`;
  const facts = l => `<dl class="facts">${l.filter(x => x[1] != null && x[1] !== "").map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>`;
  const head = heads => `<thead><tr>${heads.map(h => h[0] === "~" ? `<th scope="col" class="far">${h.slice(1)}</th>` : h[0] === "#" ? `<th scope="col" class="num">${h.slice(1)}</th>` : `<th scope="col">${h}</th>`).join("")}</tr></thead>`;
  // A long table shows its first rows, the rest on demand.
  const table = (heads, rows, cls = "") => `<div class="wide"><table class="${cls}">${head(heads)}<tbody>${rows.map((r, i) => i < 60 ? r : r.replace("<tr", "<tr hidden")).join("")}</tbody></table></div>${rows.length > 60 ? `<button type="button" class="show all">Show all ${rows.length}</button>` : ""}`;
  document.addEventListener("click", e => { if (e.target.matches(".show.all")) { $$("tr[hidden]", e.target.previousElementSibling).forEach(r => r.hidden = false); e.target.remove(); } });

  // ---- search
  const box = $("#find"), hits = $("#hits"); let index, at = -1;
  const close = () => { hits.hidden = true; at = -1; box.setAttribute("aria-expanded", "false"); box.removeAttribute("aria-activedescendant"); };
  const all = d => index ||= [
    ...Object.entries(d.m).map(([i, m]) => ({ n: m[0], u: "monsters/?id=" + i, t: `${m[2] ? "boss" : "monster"}, level ${m[1]}` })),
    ...Object.entries(d.i).map(([i, t]) => ({ n: t[0], u: "items/?id=" + i, t: d.K[t[1]].toLowerCase() + (t[2] ? ", " + t[2] : ""), i: t[4] })),
    ...Object.entries(d.q).map(([i, q]) => ({ n: q[0], u: "quests/#q" + i, t: "quest" + (q[1] ? `, level ${q[1]}` : "") })),
    ...Object.entries(d.l).map(([i, l]) => ({ n: l[0], u: "locations/#" + i, t: "location" + (l[2] ? `, level ${l[2]}–${l[3]}` : "") })),
    ...Object.entries(d.c).map(([i, c]) => ({ n: c[0], u: "classes/?id=" + i, t: "class, " + c[1] })),
    ...Object.entries(d.s).map(([i, s]) => ({ n: s[0], u: "skills/?id=" + i, t: s[1].toLowerCase() + " skill", i: s[2] }))].map(x => ({ ...x, k: plain(x.n) }));
  const show = text => { hits.innerHTML = `<li class="none">${text}</li>`; hits.hidden = false; at = -1; box.setAttribute("aria-expanded", "true"); };
  async function search() {
    const q = plain(box.value); if (q.length < 2) { if (/[^\x00-\x7f]/.test(box.value)) return show("Type the English name, as in the game."); return close(); }
    let list; try { list = all(N = await names()); } catch { return show("The database did not load. Refresh the page."); }
    if (q !== plain(box.value)) return;
    const w = q.split(" "), rank = x => x.k === q ? 0 : x.k.startsWith(q) ? 1 : (" " + x.k).includes(" " + q) ? 2 : 3;
    const l = list.filter(x => w.every(y => x.k.includes(y))).sort((x, y) => rank(x) - rank(y) || x.k.length - y.k.length).slice(0, 30);
    if (!l.length) return show("Nothing found. Check the spelling.");
    hits.innerHTML = l.map((x, i) => `<li role="option" id="hit${i}" aria-selected="false"><a href="${B + x.u}" tabindex="-1"><b>${icon(x.i)}${esc(x.n)}</b><span>${esc(x.t)}</span></a></li>`).join("");
    hits.hidden = false; at = -1; box.setAttribute("aria-expanded", "true");
  }
  function pick(i) { const o = $$("[role=option]", hits); if (!o.length) return; at = (i + o.length) % o.length; o.forEach((x, k) => x.setAttribute("aria-selected", k === at)); o[at].scrollIntoView({ block: "nearest" }); box.setAttribute("aria-activedescendant", o[at].id); }
  box.addEventListener("input", search); box.addEventListener("focus", () => box.value && search());
  box.addEventListener("keydown", e => { if (e.key === "ArrowDown") { e.preventDefault(); pick(at + 1); } else if (e.key === "ArrowUp") { e.preventDefault(); pick(at < 0 ? -1 : at - 1); } else if (e.key === "Escape") close(); });
  box.form.addEventListener("submit", async e => { e.preventDefault(); await search(); const o = $$("#hits a"); if (o.length) { const u = o[Math.max(0, at)]; close(); u.click(); } });
  document.addEventListener("click", e => e.target.closest(".find") && !e.target.closest("#hits a") || close());

  // ---- lists made from names.json: monsters, items, skills
  const list = $(".list[data-kind]"), id = new URLSearchParams(location.search).get("id");
  if (list && !id) names().then(d => {
    N = d; const kind = list.dataset.kind, f = $(".sift", list).elements, out = $("output", list), slot = $(".rows", list); let show = 100, sort = [0, 1];
    const val = v => f[v]?.value || "";
    const C = {
      m: { rows: Object.entries(d.m), heads: ["Monster", "#Level", "~Where it lives"], cells: [x => x[1][0], x => x[1][1], x => x[1][3] || ""], start: 1,
        ok: ([, m]) => m[1] >= (+val("from") || 0) && m[1] <= (+val("to") || 999) && (!val("g") || (val("g") === "a" ? m[4] : val("g") === "n" ? !m[4] && !m[2] : m[2])),
        row: ([i, m]) => `<tr><th scope="row">${mob(i)}</th><td class="num">${m[1]}</td><td class="far">${m[3] ? spot([m[3]]) : "quest, event or instance"}</td></tr>` },
      i: { rows: Object.entries(d.i), heads: ["Item", "Type", "Grade"], cells: [x => x[1][0], x => d.K[x[1][1]], x => x[1][2]], start: 0,
        ok: ([, t]) => (!val("g") || t[3] == val("g")) && (!val("c") || (t[2] || "-") === val("c")) && (!val("k") || t[1] == val("k")),
        row: ([i, t]) => `<tr><th scope="row">${item(i)}</th><td>${esc(d.K[t[1]])}</td><td>${esc(t[2])}</td></tr>` },
      s: { rows: Object.entries(d.s), heads: ["Skill", "Type", "~Who learns it"], cells: [x => x[1][0], x => x[1][1], x => ""], start: 0,
        ok: ([, s]) => (!val("g") || s[1] === val("g")) && (!val("c") || s[3].includes(val("c"))),
        row: ([i, s]) => `<tr><th scope="row"><a class="it" href="${B}skills/?id=${i}">${icon(s[2])}${esc(s[0])}</a></th><td>${s[1]}</td><td class="far">${s[3].slice(0, 3).map(c => `<a href="${B}classes/?id=${c}">${esc(d.c[c][0])}</a>`).join(", ")}${s[3].length > 3 ? ` and ${s[3].length - 3} more` : ""}</td></tr>` } }[kind];
    sort = [C.start, 1];
    if (f.k) { const fill = () => { const old = f.k.value, ks = [...new Set(C.rows.filter(([, t]) => !val("g") || t[3] == val("g")).map(([, t]) => t[1]))].sort((a, b) => d.K[a].localeCompare(d.K[b])); f.k.innerHTML = '<option value="">any</option>' + ks.map(k => `<option value="${k}">${esc(d.K[k])}</option>`).join(""); f.k.value = ks.includes(+old) && old ? old : ""; }; f.g.addEventListener("change", fill); fill(); }
    if (f.c && kind === "s") f.c.insertAdjacentHTML("beforeend", Object.entries(d.c).map(([i, c]) => `<option value="${i}">${esc(c[0])}</option>`).join(""));
    const draw = () => {
      const key = C.cells[sort[0]], l = C.rows.filter(C.ok).sort((a, b) => String(key(a)).localeCompare(String(key(b)), "en", { numeric: true }) * sort[1] || a[1][0].localeCompare(b[1][0]));
      out.textContent = l.length ? `${num(l.length)} found` : "Nothing matches. Loosen the filter.";
      slot.innerHTML = l.length ? `<div class="wide"><table class="sort">${head(C.heads)}<tbody>${l.slice(0, show).map(C.row).join("")}</tbody></table></div>${l.length > show ? '<button type="button" class="show next">Show more</button>' : ""}` : "";
      $$("thead th", slot).forEach((h, c) => { if (kind === "s" && c === 2) return; const b = document.createElement("button"); b.type = "button"; b.append(...h.childNodes); h.append(b); if (c === sort[0]) h.setAttribute("aria-sort", sort[1] > 0 ? "ascending" : "descending"); b.onclick = () => { sort = [c, c === sort[0] ? -sort[1] : 1]; draw(); }; });
      const n = $(".next", slot); if (n) n.onclick = () => { show += 200; draw(); };
    };
    f[0].form.addEventListener("input", () => { show = 100; draw(); }); f[0].form.addEventListener("submit", e => e.preventDefault()); draw();
  }).catch(() => { $(".rows", list).innerHTML = "<p>The database did not load. Refresh the page.</p>"; });

  // ---- lists that are ready in the page: quests, locations, bosses
  const ready = $(".sift.ready"); let filtered;
  if (ready) {
    const rows = $$(".quests details, .bosses tbody tr"), f = ready.elements;
    const run = () => { const from = +f.from?.value || 0, to = +f.to?.value || 999, g = f.g?.value, w = plain(f.w?.value || ""); let n = 0; const seen = new Set;
      rows.forEach(x => { const d = x.dataset, ok = (!+d.l || +d.h >= from && +d.l <= to) && (!g || d.g === g) && (!w || plain(x.textContent).includes(w)); x.hidden = !ok; n += ok; if (ok) seen.add(x.id); });
      filtered?.(seen); $("output", ready).textContent = n ? `Showing ${n} of ${rows.length}` : "Nothing matches. Loosen the filter."; };
    ready.addEventListener("input", run); ready.addEventListener("submit", e => e.preventDefault()); run();
    const open = () => { const q = document.getElementById(location.hash.slice(1)); if (q?.matches("details")) { q.hidden = false; q.open = true; q.scrollIntoView({ behavior: "instant" }); } };
    addEventListener("hashchange", open); open(); addEventListener("load", () => requestAnimationFrame(open));
    const world = $("#map");
    if (world) {
      const side = $("aside", world), marks = $$(".quests details").filter(r => r.dataset.x).map(r => ({ id: r.id, name: $("h2", r).textContent, note: +r.dataset.l ? $("summary span", r).textContent : "", kind: r.dataset.g, x: +r.dataset.x, y: +r.dataset.y }));
      const choose = m => { marks.forEach(k => k.on = k === m); map.draw(); side.hidden = !m; if (!m) return; const r = document.getElementById(m.id); $("h2", side).textContent = m.name; $(".sub", side).textContent = m.note ? "Level " + m.note : ""; $("div", side).innerHTML = $("dl", r)?.outerHTML || ""; side.scrollTop = 0; map.show(m); };
      const map = worldMap(world, { marks, open: choose }); map.all(); $(".shut", side).onclick = () => choose(null);
      filtered = seen => { marks.forEach(m => m.off = !seen.has(m.id)); map.draw(); }; run();
      $$(".quests .show").forEach(b => b.onclick = () => { const m = marks.find(k => k.id === b.closest("details").id); m.off = false; choose(m); map.go(m, Math.max(map.scale, .7)); world.scrollIntoView({ block: "center" }); });
      const loc = $(".loc"); let me;
      loc.addEventListener("submit", e => { e.preventDefault(); const n = loc.elements.xy.value.match(/-?\d+/g)?.map(Number) || [], out = $("output", loc);
        if (n.length < 2 || n[0] < -327680 || n[0] > 231000 || n[1] < -262144 || n[1] > 262144) return out.textContent = "Enter two numbers, x and y, for example 83400, 148600.";
        if (me) map.drop(me); me = map.add({ x: n[0], y: n[1], name: "You are here" }); out.textContent = "Nearest place: " + marks.map(m => [Math.hypot(m.x - n[0], m.y - n[1]), m]).sort((a, b) => a[0] - b[0])[0][1].name; });
    }
  }

  // ---- one monster, item, skill or class
  const card = $(".card");
  if (card && id) (async () => {
    const kind = card.dataset.kind; N = await names(); const all = { m: N.m, i: N.i, s: N.s, c: N.c }[kind], back = `<a class="back" href="./">All ${{ m: "monsters", i: "items", s: "skills", c: "classes" }[kind]}</a>`;
    if (!all[id]) { document.head.insertAdjacentHTML("beforeend", '<meta name="robots" content="noindex">'); card.innerHTML = back + "<h1>There is no such entry</h1><p>Try the search at the top of the page.</p>"; return; }
    const x = kind === "c" ? (await get(`c/${id % 6}`))[id] : (await get(`${kind}/${id % { m: 10, i: 16, s: 8 }[kind]}`))[id], name = all[id][0];
    document.title = name + { m: `, level ${all[id][1]}: drop and spoil`, i: ": where to get", s: ": levels, MP, classes", c: ": skills by level" }[kind] + " | Lineage 2 High Five, L2Fan";
    $("meta[name=description]").content = { m: `${name}, level ${all[id][1]} monster of Lineage 2 High Five: drop, spoil, HP, EXP and where it lives.`, i: `${name} in Lineage 2 High Five: who drops it, where to buy it and how to craft it.`, s: `${name}, a skill of Lineage 2 High Five: effect, MP and SP on every level and who learns it.`, c: `${name} in Lineage 2 High Five: all skills by level, with SP, MP and books.` }[kind];
    card.innerHTML = back + { m: monster, i: thing, s: skill, c: job }[kind](x, all[id]);
    if (kind === "c") learn(x);
    const world = $(".world", card);
    if (world) { const pins = x.p.filter(p => p[3] || p[4]).slice(0, 40).map(p => ({ x: p[3], y: p[4], name: p[0], note: x.b ? "" : "×" + p[2] })); worldMap(world, { pins }).fit(pins); }
  })().catch(() => { card.innerHTML = '<h1>The database did not load</h1><p>Refresh the page.</p>'; });

  function monster(m) {
    const goods = l => l.length ? table(["Item", "#Amount", "#Chance"], l.map(([i, a, b, c]) => `<tr><th scope="row">${item(i)}</th><td class="num">${many(a, b)}</td><td class="num">${pct(c)}</td></tr>`)) : "<p>Nothing.</p>";
    return `<h1>${esc(m.n)}</h1><p class="sub">${["Monster", "Epic boss", "Raid boss"][m.b]}, level ${m.l}${m.b ? "" : m.g ? ", aggressive" : ", does not attack first"}</p>`
      + facts([["HP", num(m.h)], ["EXP", num(m.e)], ["SP", num(m.s)], ["P. Atk. / M. Atk.", num(m.a[0]) + " / " + num(m.a[1])], ["P. Def. / M. Def.", num(m.a[2]) + " / " + num(m.a[3])], ["Respawn", m.w ? [...new Set(m.w.map(s => +(s / 3600).toFixed(1)))].join("–") + " h" : m.r ? time(m.r) : null]])
      + (m.t?.[0] ? `<p>Resists: ${m.t[0]}.</p>` : "") + (m.t?.[1] ? `<p>Weak to: ${m.t[1]}.</p>` : "")
      + `<h2>Drop</h2>${goods(m.d)}<h2>Spoil</h2>${goods(m.o)}<h2>Where it lives</h2>`
      + (m.p.length ? '<div class="world"></div>' + table(["Place", "#How many", "#Coordinates"], m.p.slice(0, 15).map(p => `<tr><th scope="row">${spot(p)}</th><td class="num">${p[2]}</td><td class="num">${p[3]}, ${p[4]}</td></tr>`)) + "<p>The <code>/loc</code> command shows your own coordinates in the game.</p>" : m.in?.length ? `<p>In an instance: ${esc(m.in.join(", "))}.</p>` : "<p>Appears during a quest, an event or in an instance.</p>")
      + (m.q ? `<h2>Needed for quests</h2><ul>${m.q.map(quest).join("")}</ul>` : "");
  }

  function thing(t, n) {
    const mobs = l => table(["Monster", "#Level", "#Amount", "#Chance", "~Where it lives"], l.map(([i, a, b, c]) => `<tr><th scope="row">${mob(i)}</th><td class="num">${N.m[i][1]}</td><td class="num">${many(a, b)}</td><td class="num">${pct(c)}</td><td class="far">${N.m[i][3] ? spot([N.m[i][3]]) : "quest or instance"}</td></tr>`));
    const mats = l => l.map(([i, c]) => item(i, c)).join(", "), ul = (l, f) => `<ul>${l.map(x => `<li>${f(x)}</li>`).join("")}</ul>`;
    let h = `<h1>${icon(n[4])}${esc(t.n)}</h1><p class="sub">${esc(t.k)}${t.c ? ", grade " + t.c : ""}</p>` + facts([...(t.s || []), ["Weight", t.w && num(t.w)], ["Base price", t.p && num(t.p) + " adena"], ["Crystals", t.y && num(t.y)]]), any = false;
    const part = (title, body) => { h += `<h2>${title}</h2>${body}`; any = true; };
    if (t.d) part("Dropped by", mobs(t.d)); if (t.o) part("Spoiled from", mobs(t.o));
    if (t.b) part("Sold by", ul(Object.entries(t.b.reduce((o, [n, p]) => ((o[p] ||= []).push(n), o), {})), ([p, n]) => `${esc(p)}: ${esc(n.join(", "))}`));
    if (t.x) part("Exchange", ul(t.x, ([c, give, who]) => `${c > 1 ? "×" + num(c) + " for " : "For "}${mats(give)}, at ${esc([...new Set(who.map(w => w.join(", ")))].join("; "))}`));
    if (t.r) part("Crafting", t.r.map(([r, lv, ok, c, ing, dw, rare]) => `<p>${item(r)}, ${dw ? "dwarven craft" : "common craft"} level ${lv}, success ${ok}%${c > 1 ? ", makes ×" + num(c) : ""}${rare ? ", a rare result" : ""}.</p>` + table(["Material", "#Amount"], ing.map(([i, n]) => `<tr><th scope="row">${item(i)}</th><td class="num">${num(n)}</td></tr>`))).join(""));
    if (t.f) part("Found in", ul(t.f.slice(0, 20), ([b, c]) => `${item(b)}, ${pct(c)}`));
    if (t.q) part("Given in quests", `<ul>${t.q.map(quest).join("")}</ul>`);
    if (t.m) h += "<h2>This recipe makes</h2>" + ul(t.m, i => item(i));
    if (t.in) h += "<h2>What is inside</h2>" + table(["Item", "#Amount", "#Chance"], t.in.map(([i, a, b, c]) => `<tr><th scope="row">${item(i)}</th><td class="num">${many(a, b)}</td><td class="num">${pct(c)}</td></tr>`));
    if (t.t) h += "<h2>Armor set</h2>" + t.t.map(([n, text, parts]) => `<p><b>${esc(n)}</b>${text ? ": " + esc(text) : ""}</p>` + ul(parts, i => item(i))).join("");
    if (t.u) h += "<h2>Used to craft</h2>" + table(["Item", "Type"], t.u.map(i => `<tr><th scope="row">${item(i)}</th><td>${esc(N.K[N.i[i][1]])}</td></tr>`));
    return h + (any ? "" : "<h2>Where to get</h2><p>From crystallizing gear of the same grade, or from fishing.</p>");
  }

  const rank = g => g[0] === g[1] ? g[0] : g[0] + "–" + g[1];
  function skill(s, n) {
    const rows = Object.entries(s.l), one = k => new Set(rows.map(([, r]) => r[k])).size === 1, last = rows[rows.length - 1][1], same = one(0);
    const cols = [[1, "MP", num], [2, "HP", num], [3, "Cast time", time], [4, "Reuse", time], [5, "Range", num], [6, "Lasts", time]].filter(c => rows.some(([, r]) => r[c[0]])), loose = cols.filter(c => !one(c[0]));
    return `<h1>${icon(n[2])}${esc(s.n)}</h1><p class="sub">${s.k} skill</p><p>${esc(last[0])}</p>` + (same ? "" : `<p>This is the text for level ${rows[rows.length - 1][0]}.</p>`)
      + facts(cols.filter(c => one(c[0])).map(c => [c[1], c[2](last[c[0]])]))
      + "<h2>Who learns it</h2>" + table(["Class", "#Skill level", "#Your level", "#SP", "~Book"], s.c.flatMap(([k, l]) => l.map(g => `<tr><th scope="row"><a href="${B}classes/?id=${k}">${esc(N.c[k][0])}</a></th><td class="num">${rank(g)}</td><td class="num">${g[2] || "–"}</td><td class="num">${num(g[3])}</td><td class="far">${g[4].map(b => item(b)).join(", ")}</td></tr>`)))
      + (rows.length > 1 && (loose.length || !same) ? "<h2>Levels</h2>" + table(["Level", ...same ? [] : ["Effect"], ...loose.map(c => "#" + c[1])], rows.map(([l, r]) => `<tr><th scope="row">${l}</th>${same ? "" : `<td>${esc(r[0])}</td>`}${loose.map(c => `<td class="num">${r[c[0]] ? c[2](r[c[0]]) : "–"}</td>`).join("")}</tr>`)) : "");
  }

  const link = c => `<a href="${B}classes/?id=${c}">${esc(N.c[c][0])}</a>`;
  function job(c) {
    return `<h1>${esc(c.n)}</h1><p class="sub">${esc(c.race)}${["", ", first class", ", second class", ", third class"][c.tier] || ""}</p>${c.line.length > 1 ? `<p>Way to it: ${c.line.map((x, i) => i === c.line.length - 1 ? `<b>${esc(c.n)}</b>` : link(x)).join(" → ")}</p>` : ""}${c.next.length ? `<p>Becomes: ${c.next.map(link).join(", ")}</p>` : ""}
      <form class="sift"><label>Type<select name="g"><option value="">all</option><option>Active</option><option>Passive</option><option>Toggle</option></select></label></form><div class="learn"></div>`;
  }
  // Several levels of a skill learned at once are one row; numbers that differ stand side by side: Power 615 / 654 / 694.
  const beside = l => { const p = l.map(t => t.split(/(\d+(?:\.\d+)?)/)); return p.every(x => x.length === p[0].length && x.every((v, i) => i % 2 || v === p[0][i])) ? p[0].map((v, i) => i % 2 && new Set(p.map(x => x[i])).size > 1 ? `<b>${[...new Set(p.map(x => x[i]))].join(" / ")}</b>` : esc(v)).join("") : esc(l[l.length - 1]); };
  function learn(c) {
    const form = $(".sift", card), out = $(".learn", card);
    const run = () => {
      const by = {}; c.learn.forEach(x => { if (!form.g.value || N.s[x[0]][1] === form.g.value) (by[x[3]] ||= []).push(x); });
      const levels = Object.keys(by).map(Number).sort((a, b) => a - b);
      out.innerHTML = levels.length ? `<nav class="jump" aria-label="Character level"><span>Level</span>${levels.map(l => `<a href="#level-${l}">${l}</a>`).join("")}</nav>` + levels.map(l => {
        const sp = by[l].reduce((n, x) => n + x[4], 0);
        return `<section id="level-${l}"><h2>Level ${l}${sp ? `<small>${num(sp)} SP for all</small>` : ""}</h2><ul>${by[l].sort((a, b) => N.s[a[0]][0].localeCompare(N.s[b[0]][0])).map(([i, a, b, , cost, books, rows]) => {
          const pay = (k, name) => rows.some(r => r[k]) ? `<span><b>${[...new Set(rows.map(r => r[k]))].join(" / ")}</b> ${name}</span>` : "";
          return `<li>${icon(N.s[i][2])}<div><h3><a href="${B}skills/?id=${i}">${esc(N.s[i][0])}</a> <span>${rank([a, b])}</span></h3><p>${beside(rows.map(r => r[0]))}</p>${books.length ? `<p class="book">Needs ${books.map(b => item(b)).join(", ")}</p>` : ""}</div><div class="cost"><span>${N.s[i][1]}</span>${pay(1, "MP")}${pay(2, "HP")}<span>${cost ? `<b>${num(cost)}</b> SP` : "no SP"}</span></div></li>`; }).join("")}</ul></section>`; }).join("") : "<p>This class learns no skills of this type.</p>";
    };
    form.addEventListener("input", run); form.addEventListener("submit", e => e.preventDefault()); run();
  }
})();
