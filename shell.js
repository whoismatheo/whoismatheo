/* whoismatheo — page shell: theme, section navigation and the profile header.
   Presence, music, i18n and the letter live in script.js / minecraft.js; this file only handles the shell. */
(() => {
  "use strict";
  const root = document.documentElement, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- theme: dark (default) | light | system ---------- */
  const MODES = ["dark", "light", "system"], dark = matchMedia("(prefers-color-scheme: dark)"), meta = $("meta[name=theme-color]");
  const prefOf = () => { const v = store.get("theme"); return MODES.includes(v) ? v : "dark"; };
  let tt = 0;
  function applyTheme(pref, animate) {
    const eff = pref === "system" ? (dark.matches ? "dark" : "light") : pref;
    if (animate && !calm) { root.classList.add("tt"); clearTimeout(tt); tt = setTimeout(() => root.classList.remove("tt"), 320); }
    root.dataset.theme = eff; root.dataset.themePref = pref;
    if (meta) meta.content = eff === "dark" ? "#050505" : "#e4e4e6";
    $$("[data-theme-set]").forEach(b => b.setAttribute("aria-checked", String(b.dataset.themeSet === pref)));
  }
  applyTheme(prefOf(), false);
  const onScheme = () => { if (prefOf() === "system") applyTheme("system", true); };
  dark.addEventListener ? dark.addEventListener("change", onScheme) : dark.addListener && dark.addListener(onScheme);
  const tw = $("#themewrap"), tb = $("#theme"), tm = $("#theme-menu");
  const tItems = () => $$("#theme-menu [data-theme-set]");
  function tOpen() { tm.hidden = false; tb.setAttribute("aria-expanded", "true"); const cur = tItems().find(b => b.getAttribute("aria-checked") === "true") || tItems()[0]; cur.focus(); }
  function tClose(back) { if (tm.hidden) return; tm.hidden = true; tb.setAttribute("aria-expanded", "false"); if (back) tb.focus(); }
  tb.addEventListener("click", () => tm.hidden ? tOpen() : tClose(true));
  tb.addEventListener("keydown", e => { if (e.key === "ArrowDown") { e.preventDefault(); tOpen(); } });
  tItems().forEach(b => b.addEventListener("click", () => { store.set("theme", b.dataset.themeSet); applyTheme(b.dataset.themeSet, true); tClose(true); }));
  tm.addEventListener("keydown", e => {
    const it = tItems(), i = it.indexOf(document.activeElement);
    if (e.key === "ArrowDown") it[(i + 1) % it.length].focus(); else if (e.key === "ArrowUp") it[(i - 1 + it.length) % it.length].focus();
    else if (e.key === "Escape") { e.stopPropagation(); tClose(true); } else if (e.key === "Tab") { tClose(false); return; } else return;
    e.preventDefault();
  });
  document.addEventListener("pointerdown", e => { if (!tw.contains(e.target)) tClose(false); });

  /* ---------- section navigation: smooth scroll + active link ---------- */
  const links = $$("[data-nav]"), ids = ["home", "about", "discord", "music", "minecraft"];
  const secs = ids.map(id => document.getElementById(id)).filter(Boolean);
  let lock = 0;
  const setActive = id => links.forEach(a => { if (a.dataset.nav === id) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
  links.forEach(a => a.addEventListener("click", e => {
    const t = document.getElementById(a.dataset.nav); if (!t) return;
    e.preventDefault(); t.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" }); lock = performance.now() + 1300; setActive(a.dataset.nav);
    try { history.replaceState(null, "", "#" + a.dataset.nav); } catch (er) {}
  }));
  if ("IntersectionObserver" in window) {
    const vis = new Map();
    const io = new IntersectionObserver(es => {
      if (performance.now() < lock) return;
      if (scrollY < 40) { setActive("home"); return; }
      es.forEach(en => vis.set(en.target.id, en.isIntersecting ? en.intersectionRatio : 0));
      const best = [...vis.entries()].sort((a, b) => b[1] - a[1])[0];
      if (best && best[1] > 0) setActive(best[0]);
    }, { threshold: [0, .25, .5, .75, 1], rootMargin: "-20% 0px -30% 0px" });
    secs.forEach(s => io.observe(s));
  }
  setActive(location.hash.slice(1) && ids.includes(location.hash.slice(1)) ? location.hash.slice(1) : "home");
  addEventListener("scroll", () => { if (performance.now() < lock) return; if (scrollY < 40) setActive("home"); else if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) setActive(ids[ids.length - 1]); }, { passive: true });

  /* ---------- profile header: mirrors the live Discord data already rendered by script.js (nothing is invented) ---------- */
  (() => {
    const av = $("#av"), nm = $("#name"), st = $("#st-dot"), stt = $("#status"), cu = $("#custom"), bio = $("#bio");
    const hAv = $("#hero-av"), hFb = $("#hero-fb"), hDot = $("#hero-dot"), hBio = $("#hero-bio"), cSt = $("#chip-st"), cStT = $("#chip-st-t"), cDot = $("#chip-dot"), cCu = $("#chip-custom");
    if (!av || !hAv) return;
    let q = 0;
    const sync = () => {
      q = 0;
      const src = !av.hidden && av.getAttribute("src");
      if (src) { if (hAv.getAttribute("src") !== src) hAv.src = src; hAv.hidden = false; hFb.hidden = true; } else { hAv.hidden = true; hFb.hidden = false; }
      const s = st && st.dataset.s; hDot.dataset.s = s || ""; hDot.hidden = !s; cDot.dataset.s = s || "";
      const t = stt ? stt.textContent.trim() : ""; cStT.textContent = t; cSt.hidden = !t;
      const c = cu && !cu.hidden ? cu.textContent.trim() : ""; cCu.textContent = c; cCu.hidden = !c;
      const b = bio && !bio.hidden ? bio.textContent.trim() : ""; hBio.textContent = b; hBio.hidden = !b;
    };
    const queue = () => { if (!q) q = requestAnimationFrame(sync); };
    const mo = new MutationObserver(queue);
    [[av, { attributes: true, attributeFilter: ["src", "hidden"] }], [st, { attributes: true, attributeFilter: ["data-s"] }], [stt, { childList: true, characterData: true, subtree: true }], [cu, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ["hidden"] }], [bio, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ["hidden"] }]].forEach(([n, o]) => { if (n) mo.observe(n, o); });
    sync();
  })();
})();
