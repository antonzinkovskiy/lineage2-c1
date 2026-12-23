(() => {
  const S = window.SITE, D = window.I18N, $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
  // Ukrainian comes from the markup, so remember it before the first switch.
  const attrs = { "data-t": e => e.textContent, "data-t-label": e => e.getAttribute("aria-label"), "data-t-alt": e => e.alt };
  D.uk.pageTitle = document.title;
  for (const a in attrs) $$(`[${a}]`).forEach(e => { D.uk[e.getAttribute(a)] ??= attrs[a](e); });

  let lang = "uk";
  function setLang(l) {
    lang = D[l] ? l : "uk"; const t = k => D[lang][k] ?? D.uk[k];
    document.documentElement.lang = lang; document.title = t("pageTitle");
    $$("[data-t]").forEach(e => e.textContent = t(e.dataset.t));
    $$("[data-t-label]").forEach(e => e.setAttribute("aria-label", t(e.dataset.tLabel)));
    $$("[data-t-alt]").forEach(e => e.alt = t(e.dataset.tAlt));
    $$("[data-lang]").forEach(b => b.setAttribute("aria-pressed", b.dataset.lang === lang));
    $("#state").textContent = t(S.open ? "stateOpen" : "stateSoon"); $(".status").classList.toggle("open", S.open);
    $("#rateBadge").hidden = !S.rates; $("#rateBadge").textContent = S.rates ? `${t("rates")} ${S.rates}` : "";
    $("#clientNote").textContent = !S.client ? t("clientSoon") : S.clientSize ? `ZIP, ${S.clientSize.toLocaleString(lang)} ${t("size")}` : "";
  }
  let saved = null; try { saved = localStorage.getItem("lang"); } catch {}
  setLang(saved || "uk");
  $$("[data-lang]").forEach(b => b.onclick = () => { setLang(b.dataset.lang); try { localStorage.setItem("lang", lang); } catch {} });

  // Without a link the button stays visible but inactive.
  if (S.client) $("#client").href = S.client; else $("#client").setAttribute("aria-disabled", "true");

  if (S.torrent) { $("#torrent").href = S.torrent; $("#torrent").hidden = false; }
  if (S.torrentZip) { $("#torrent-zip").href = S.torrentZip; $("#torrent-zip").hidden = false; }
  if (S.launcher) { $("#launcher").href = S.launcher; $("#launcherBox").hidden = false; }

  const icons = {
    telegram: "M21.9 3.6 18.7 19c-.2 1-.9 1.300-1.800.8l-4.900-3.600-2.400 2.300c-.3.3-.5.5-1 .5l.4-5L18 5.800c.4-.4-.1-.6-.6-.2L6.200 12.600 1.400 11.100c-1-.3-1-1 .2-1.500L20.500 2.300c.9-.3 1.600.2 1.400 1.300Z",
    discord: "M19.600 5.300A17 17 0 0 0 15.400 4l-.5 1a15 15 0 0 0-5.800 0l-.5-1a17 17 0 0 0-4.200 1.300C1.700 9.300 1 13.200 1.300 17a17 17 0 0 0 5.200 2.600l1.100-1.800-1.700-.8.4-.3a12 12 0 0 0 11.400 0l.4.3-1.700.8 1.100 1.800a17 17 0 0 0 5.200-2.600c.4-4.400-.7-8.300-3.100-11.700ZM8.500 14.700c-1 0-1.800-.9-1.800-2.100s.8-2.100 1.800-2.100 1.900 1 1.800 2.100c0 1.200-.8 2.100-1.800 2.100Zm7 0c-1 0-1.800-.9-1.800-2.100s.8-2.100 1.800-2.100 1.900 1 1.800 2.100c0 1.200-.8 2.100-1.800 2.100Z",
    instagram: "M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5Zm0 2a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3H7Zm5 3a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm5.300-3.500a1.200 1.200 0 1 1 0 2.400 1.200 1.200 0 0 1 0-2.400Z",
    facebook: "M13.500 22v-8.500h2.900l.5-3.500h-3.400V7.800c0-1 .4-1.700 1.800-1.700H17V3.100A20 20 0 0 0 14.500 3C11.900 3 10 4.600 10 7.500V10H7v3.500h3V22h3.500Z"
  };
  if (S.links.discord) { $("#discord").href = S.links.discord; $("#discord").hidden = false; }
  for (const [n, url] of Object.entries(S.links)) if (url && icons[n]) {
    const a = document.createElement("a"); a.href = url; a.rel = "noopener"; a.target = "_blank"; a.setAttribute("aria-label", n[0].toUpperCase() + n.slice(1));
    a.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[n]}"/></svg>`; $("#social").append(a);
  }

  const menu = $("#menu"), burger = $(".burger"), toggle = o => { menu.classList.toggle("open", o); burger.setAttribute("aria-expanded", o); };
  burger.onclick = () => toggle(!menu.classList.contains("open"));
  menu.addEventListener("click", e => e.target.closest("nav a") && toggle(false));
  addEventListener("keydown", e => { if (e.key === "Escape" && menu.classList.contains("open")) { toggle(false); burger.focus(); } });

  const links = $$(".rail a, .menu nav a");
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
