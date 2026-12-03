/* whoismatheo — desktop environment: theme, windows (desktop) and full-screen panels (mobile).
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
    if (meta) meta.content = eff === "dark" ? "#0c0c0d" : "#f2f2f4";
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

  /* ---------- clock (menubar) ---------- */
  const clock = $("#clock");
  function tick() { try { clock.textContent = new Intl.DateTimeFormat(root.lang || "en", { weekday: "short", hour: "2-digit", minute: "2-digit" }).format(new Date()); } catch (e) { clock.textContent = ""; } }
  window.deskRefresh = tick; tick(); setInterval(() => { if (!document.hidden) tick(); }, 30000);

  /* ---------- centred identity (mirrors the live Discord avatar / name; hidden until there is one) ---------- */
  (() => {
    const box = $("#deskid"), av = $("#av"), nm = $("#name"), un = $("#uname"), iA = $("#deskid-av"), iN = $("#deskid-name"), iS = $("#deskid-sub");
    if (!box || !av || !nm) return;
    let q = 0;
    const sync = () => {
      q = 0; const src = !av.hidden && av.getAttribute("src");
      if (src) { if (iA.getAttribute("src") !== src) iA.src = src; } else iA.removeAttribute("src");
      iA.hidden = !src; iN.textContent = nm.textContent === "—" ? "" : nm.textContent; iS.textContent = un && !un.hidden ? un.textContent : "";
      box.hidden = !iN.textContent;
    };
    const queue = () => { if (!q) q = requestAnimationFrame(sync); };
    const mo = new MutationObserver(queue);
    mo.observe(av, { attributes: true, attributeFilter: ["src", "hidden"] }); mo.observe(nm, { childList: true, characterData: true, subtree: true }); if (un) mo.observe(un, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ["hidden"] });
    sync();
  })();

  /* ---------- windows ---------- */
  const NAMES = ["discord", "about", "minecraft", "music"], mq = matchMedia("(min-width: 1100px)");
  const el = {}; NAMES.forEach(n => { el[n] = document.getElementById(n); });
  // default layout as fractions of the work area (x, y, w, h): asymmetric, overlapping, different sizes
  const DEF = { discord: [.03, .09, .28, .84], about: [.255, .15, .27, .34], minecraft: [.62, .07, .35, .74], music: [.30, .52, .34, .44] };
  const MIN_W = 320, MIN_H = 220, KEY = "wm31";
  let st = {}, z = 10, focus = null, mb = 44;
  function load() {
    let saved = {}; try { saved = JSON.parse(store.get(KEY) || "{}") || {}; } catch (e) {}
    NAMES.forEach((n, i) => {
      const s = saved[n], d = DEF[n], ok = s && [s.x, s.y, s.w, s.h].every(v => typeof v === "number" && isFinite(v));
      st[n] = { x: ok ? s.x : d[0], y: ok ? s.y : d[1], w: ok ? s.w : d[2], h: ok ? s.h : d[3], vis: "open", max: false, z: i + 1 };
    });
  }
  const save = () => store.set(KEY, JSON.stringify(Object.fromEntries(NAMES.map(n => [n, { x: st[n].x, y: st[n].y, w: st[n].w, h: st[n].h }]))));
  const area = () => { mb = ($(".menubar") || { offsetHeight: 44 }).offsetHeight; return { W: innerWidth, H: innerHeight - mb, top: mb }; };
  function place(n) {
    const a = area(), s = st[n], e = el[n]; let x, y, w, h;
    if (s.max) { x = 12; y = a.top + 12; w = a.W - 24; h = a.H - 24; }
    else {
      w = Math.max(MIN_W, Math.min(a.W - 16, s.w * a.W)); h = Math.max(MIN_H, Math.min(a.H - 16, s.h * a.H));
      x = Math.max(-w + 120, Math.min(a.W - 120, s.x * a.W)); y = Math.max(a.top, Math.min(innerHeight - 48, a.top + s.y * a.H));
    }
    e.style.setProperty("--x", Math.round(x) + "px"); e.style.setProperty("--y", Math.round(y) + "px");
    e.style.setProperty("--w", Math.round(w) + "px"); e.style.setProperty("--h", Math.round(h) + "px");
  }
  function render() {
    const desk = mq.matches;
    root.dataset.mode = desk ? "desktop" : "mobile";
    NAMES.forEach(n => {
      const e = el[n], s = st[n], shown = s.vis !== "closed" && (desk ? s.vis === "open" : true);
      if (!e.classList.contains("winout")) e.dataset.state = s.vis;
      e.classList.toggle("focus", focus === n && s.vis === "open");
      e.classList.toggle("max", s.max && s.vis === "open");
      e.style.zIndex = desk ? s.z : "";
      if (desk && shown) place(n);
    });
    const dock = $("#dock"); let anyMin = false;
    $$("#dock [data-win-link]").forEach(a => { const m = st[a.dataset.winLink].vis === "min"; a.hidden = !m; anyMin = anyMin || m; });
    if (dock) dock.hidden = !anyMin || !desk;
    $$("[data-win-link]").forEach(a => { const n = a.dataset.winLink; a.dataset.st = st[n].vis; if (focus === n && st[n].vis === "open") a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
  }
  function raise(n) { if (st[n].z === z && focus === n) return; focus = n; st[n].z = ++z; render(); }
  function pop(n) { if (calm) return; const e = el[n]; e.classList.remove("winpop"); void e.offsetWidth; e.classList.add("winpop"); }
  function setVis(n, vis) {
    const e = el[n], s = st[n];
    if (s.vis === vis) return;
    const leaving = vis !== "open" && s.vis === "open" && !calm && !(vis === "min" && !mq.matches);
    const commit = () => { e.classList.remove("winout"); s.vis = vis; if (vis !== "open") s.max = false; if (focus === n && vis !== "open") focus = null; render(); };
    if (leaving) { e.classList.add("winout"); setTimeout(commit, 170); } else commit();
  }
  function openWin(n, scroll) {
    if (!NAMES.includes(n)) return;
    const was = st[n].vis !== "open"; st[n].vis = "open"; el[n].classList.remove("winout"); focus = null; raise(n); if (was) pop(n);
    if (!mq.matches && scroll) { try { el[n].scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" }); } catch (e) { el[n].scrollIntoView(); } }
  }
  document.addEventListener("click", e => {
    const a = e.target.closest && e.target.closest("[data-win-link]"); if (!a) return;
    e.preventDefault(); const n = a.dataset.winLink; openWin(n, true);
    try { history.replaceState(null, "", "#" + n); } catch (er) {}
  });
  addEventListener("hashchange", () => { const n = location.hash.slice(1); if (NAMES.includes(n)) openWin(n, true); });
  NAMES.forEach(n => {
    const e = el[n], bar = e.querySelector(".wbar"), res = e.querySelector(".wres");
    e.addEventListener("pointerdown", () => { if (st[n].vis === "open") raise(n); }, true);
    e.addEventListener("animationend", ev => { if (ev.target === e) e.classList.remove("winpop"); });
    e.querySelector("[data-act=close]").addEventListener("click", () => setVis(n, "closed"));
    e.querySelector("[data-act=min]").addEventListener("click", () => setVis(n, "min"));
    const zoom = () => { st[n].max = !st[n].max; render(); };
    e.querySelector("[data-act=zoom]").addEventListener("click", zoom);
    bar.addEventListener("dblclick", ev => { if (!ev.target.closest("button")) zoom(); });
    const grips = [["n", "wr wr-n"], ["s", "wr wr-s"], ["e", "wr wr-e"], ["w", "wr wr-w"], ["nw", "wr wr-nw"], ["ne", "wr wr-ne"], ["sw", "wr wr-sw"]];
    grips.forEach(([d, c]) => { const h = document.createElement("i"); h.className = c; h.dataset.d = d; h.setAttribute("aria-hidden", "true"); e.appendChild(h); });
    res.dataset.d = "se";
    let g = null, raf = 0, lx = 0, ly = 0;
    const frame = () => {
      raf = 0; if (!g) return;
      const dx = lx - g.px, dy = ly - g.py, a = g.a; let { x, y, w, h } = g.r;
      if (g.mode === "move") { x = Math.max(-w + 120, Math.min(a.W - 120, x + dx)); y = Math.max(a.top, Math.min(innerHeight - 48, y + dy)); }
      else {
        const d = g.d, right = g.r.x + g.r.w, bottom = g.r.y + g.r.h;
        if (d.includes("e")) w = Math.max(MIN_W, Math.min(a.W - x, g.r.w + dx));
        if (d.includes("s")) h = Math.max(MIN_H, Math.min(innerHeight - y, g.r.h + dy));
        if (d.includes("w")) { w = Math.max(MIN_W, Math.min(right, g.r.w - dx)); x = right - w; }
        if (d.includes("n")) { const ny = Math.max(a.top, Math.min(bottom - MIN_H, g.r.y + dy)); h = bottom - ny; y = ny; }
      }
      g.cur = { x, y, w, h };
      e.style.setProperty("--x", Math.round(x) + "px"); e.style.setProperty("--y", Math.round(y) + "px");
      e.style.setProperty("--w", Math.round(w) + "px"); e.style.setProperty("--h", Math.round(h) + "px");
    };
    const begin = (ev, mode, d) => {
      if (!mq.matches || st[n].max || ev.button > 0) return;
      const r = e.getBoundingClientRect(); g = { mode, d, px: ev.clientX, py: ev.clientY, r: { x: r.left, y: r.top, w: r.width, h: r.height }, a: area(), id: ev.pointerId, src: ev.currentTarget };
      lx = ev.clientX; ly = ev.clientY; g.src.setPointerCapture(ev.pointerId); e.classList.add("drag"); root.classList.add("dragging"); ev.preventDefault();
    };
    const move = ev => { if (!g || ev.pointerId !== g.id) return; lx = ev.clientX; ly = ev.clientY; if (!raf) raf = requestAnimationFrame(frame); };
    const end = ev => {
      if (!g || (ev && ev.pointerId !== g.id)) return;
      if (raf) { cancelAnimationFrame(raf); frame(); }
      const c = g.cur, a = g.a; g = null; e.classList.remove("drag"); root.classList.remove("dragging");
      if (c) { st[n].x = c.x / a.W; st[n].y = (c.y - a.top) / a.H; st[n].w = c.w / a.W; st[n].h = c.h / a.H; save(); }
    };
    bar.addEventListener("pointerdown", ev => { if (ev.target.closest("button")) return; begin(ev, "move"); });
    e.querySelectorAll(".wr, .wres").forEach(h => h.addEventListener("pointerdown", ev => begin(ev, "resize", h.dataset.d)));
    [bar, ...e.querySelectorAll(".wr, .wres")].forEach(t => { t.addEventListener("pointermove", move); t.addEventListener("pointerup", end); t.addEventListener("pointercancel", end); t.addEventListener("lostpointercapture", end); });
  });
  addEventListener("keydown", e => { if (e.key === "Escape" && !document.querySelector("dialog[open]") && !$("#langwrap.open")) { const m = NAMES.find(n => st[n].max && st[n].vis === "open"); if (m) { st[m].max = false; render(); } } });
  let rt = 0; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(render, 80); });
  (mq.addEventListener ? mq.addEventListener.bind(mq, "change") : mq.addListener.bind(mq))(render);

  load();
  const h0 = location.hash.slice(1);
  focus = NAMES.includes(h0) ? h0 : "about"; st[focus].z = ++z;
  render();
  if (NAMES.includes(h0) && !mq.matches) setTimeout(() => { try { el[h0].scrollIntoView({ block: "start" }); } catch (e) {} }, 60);
})();
