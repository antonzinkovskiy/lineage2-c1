// The list of clans: written by the game machine once a day (cloud/l2-clans.py). Names come from players, so only textContent here.
(async () => {
  const $ = q => document.querySelector(q), show = id => { for (const x of ["Wait", "None", "Fail", "List"]) $("#clans" + x).hidden = x !== id; };
  try {
    const r = await fetch(window.SITE.clans, { signal: AbortSignal.timeout(10000) });
    if (!r.ok) throw r.status;
    const { clans } = await r.json();
    if (!clans.length) return show("None");
    for (const c of clans) {
      const row = $("#clansList tbody").insertRow(), name = document.createElement("th");
      name.scope = "row"; name.textContent = c.name; row.append(name);
      for (const v of [c.level, c.leader, c.members, c.alliance, [c.castle, c.hall].filter(Boolean).join(", ")]) row.insertCell().textContent = v || (v === 0 ? "0" : "–");
    }
    show("List");
  } catch { show("Fail"); }
})();
