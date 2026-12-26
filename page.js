// Menu, current section and embers: for every page.
(() => {
  const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
  const menu = $("#menu"), burger = $(".burger"), toggle = o => { menu.classList.toggle("open", o); burger.setAttribute("aria-expanded", o); };
  burger.onclick = () => toggle(!menu.classList.contains("open"));
  menu.addEventListener("click", e => e.target.closest("nav a") && toggle(false));
  addEventListener("keydown", e => { if (e.key === "Escape" && menu.classList.contains("open")) { toggle(false); burger.focus(); } });

  // The language picked by hand stays; index.html reads it.
  $$(".langs a").forEach(a => a.addEventListener("click", () => { try { localStorage.pickedLang = a.lang } catch {} }));

  const links = $$(".rail a, .menu nav a").filter(a => a.hash);
  const spy = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && links.forEach(a => a.hash === "#" + e.target.id ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"))), { rootMargin: "-50% 0px -49% 0px" });
  $$("main section").forEach(s => spy.observe(s));

  // Embers: soft round sparks rising from the fire bowls. Only the visible section is animated.
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const run = new Map(), io = new IntersectionObserver(es => es.forEach(e => { const f = run.get(e.target); f.on = e.isIntersecting; }));
    $$(".embers").forEach(c => {
      const f = { on: false, x: c.getContext("2d"), p: [] }; run.set(c, f); io.observe(c);
      new ResizeObserver(() => { c.width = c.clientWidth; c.height = c.clientHeight; const n = Math.min(70, c.width / 24 | 0); f.p = Array.from({ length: n }, () => spark(c, Math.random() * c.height)); }).observe(c);
    });
    function spark(c, y) { const big = Math.random() ** 5; return { x: Math.random() * c.width, y: y ?? c.height + 20, r: .7 + big * 9, v: 12 + Math.random() * 34, a: .25 + Math.random() * .6 - big * .25, s: Math.random() * 6.3, h: 22 + Math.random() * 16 }; }
    let last = 0;
    requestAnimationFrame(function step(t) {
      const dt = Math.min(.05, (t - last) / 1000); last = t;
      run.forEach((f, c) => {
        if (!f.on) return; const g = f.x; g.clearRect(0, 0, c.width, c.height);
        f.p.forEach((q, i) => {
          q.y -= q.v * dt; q.x += Math.sin(t / 1400 + q.s) * 14 * dt; if (q.y < -20) f.p[i] = spark(c);
          const a = q.a * (.75 + .25 * Math.sin(t / 260 + q.s)); g.fillStyle = `hsla(${q.h} 100% 62% / ${a})`; g.beginPath(); g.arc(q.x, q.y, q.r, 0, 7); g.fill();
        });
      });
      requestAnimationFrame(step);
    });
  }
})();
