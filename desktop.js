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

  /* ---------- windows ---------- */
  const NAMES = ["discord", "about", "minecraft", "music"], mq = matchMedia("(min-width: 1100px)");
  const el = {}; NAMES.forEach(n => { el[n] = document.getElementById(n); });
  // default layout as fractions of the work area (x, y, w, h): asymmetric, overlapping, different sizes
  const DEF = { discord: [.03, .07, .28, .86], about: [.255, .12, .27, .36], minecraft: [.62, .06, .35, .72], music: [.30, .52, .34, .44] };
  const MIN_W = 320, MIN_H = 220, KEY = "wm3";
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
    let drag = null;
    bar.addEventListener("pointerdown", ev => {
      if (!mq.matches || st[n].max || ev.button > 0 || ev.target.closest("button")) return;
      const a = area(), r = e.getBoundingClientRect(); drag = { px: ev.clientX, py: ev.clientY, x: r.left, y: r.top, a }; bar.setPointerCapture(ev.pointerId); e.classList.add("drag"); ev.preventDefault();
    });
    bar.addEventListener("pointermove", ev => {
      if (!drag) return; const r = e.getBoundingClientRect();
      const x = Math.max(-r.width + 120, Math.min(innerWidth - 120, drag.x + ev.clientX - drag.px)), y = Math.max(drag.a.top, Math.min(innerHeight - 48, drag.y + ev.clientY - drag.py));
      st[n].x = x / drag.a.W; st[n].y = (y - drag.a.top) / drag.a.H; place(n);
    });
    const endDrag = () => { if (!drag) return; drag = null; e.classList.remove("drag"); save(); };
    bar.addEventListener("pointerup", endDrag); bar.addEventListener("pointercancel", endDrag);
    let rs = null;
    res.addEventListener("pointerdown", ev => { if (!mq.matches || st[n].max) return; const r = e.getBoundingClientRect(); rs = { px: ev.clientX, py: ev.clientY, w: r.width, h: r.height, a: area() }; res.setPointerCapture(ev.pointerId); e.classList.add("drag"); ev.preventDefault(); });
    res.addEventListener("pointermove", ev => { if (!rs) return; st[n].w = Math.max(MIN_W, rs.w + ev.clientX - rs.px) / rs.a.W; st[n].h = Math.max(MIN_H, rs.h + ev.clientY - rs.py) / rs.a.H; place(n); });
    const endRs = () => { if (!rs) return; rs = null; e.classList.remove("drag"); save(); };
    res.addEventListener("pointerup", endRs); res.addEventListener("pointercancel", endRs);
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
