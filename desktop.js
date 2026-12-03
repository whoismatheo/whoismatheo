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
    if (meta) meta.content = eff === "dark" ? "#1b2230" : "#e9efec";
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
  const NAMES = ["about", "discord", "minecraft", "music"], mq = matchMedia("(min-width: 1100px)");
  const el = {}; NAMES.forEach(n => { el[n] = document.getElementById(n); });
  // default layout as fractions of the work area (x, y, w, h)
  const DEF = { discord: [.025, .05, .29, .72], about: [.335, .05, .31, .36], music: [.335, .44, .31, .51], minecraft: [.665, .05, .31, .86] };
  const MIN_W = 340, MIN_H = 240;
  let st = {}, z = 10, focus = null, current = null, pushed = false, mb = 44;
  const KEY = "wm2";
  function load() {
    let saved = {}; try { saved = JSON.parse(store.get(KEY) || "{}") || {}; } catch (e) {}
    NAMES.forEach((n, i) => {
      const s = saved[n], d = DEF[n], ok = s && [s.x, s.y, s.w, s.h].every(v => typeof v === "number" && isFinite(v));
      st[n] = { x: ok ? s.x : d[0], y: ok ? s.y : d[1], w: ok ? s.w : d[2], h: ok ? s.h : d[3], closed: !!(s && s.closed), max: false, z: i + 1 };
    });
  }
  const save = () => store.set(KEY, JSON.stringify(Object.fromEntries(NAMES.map(n => [n, { x: st[n].x, y: st[n].y, w: st[n].w, h: st[n].h, closed: st[n].closed }]))));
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
    e.style.zIndex = s.z; e.classList.toggle("max", s.max);
  }
  function render() {
    const desk = mq.matches;
    root.dataset.mode = desk ? "desktop" : "mobile";
    NAMES.forEach(n => {
      const open = desk ? !st[n].closed : current === n;
      el[n].dataset.state = open ? "open" : "closed";
      el[n].classList.toggle("focus", desk && focus === n && open);
      if (desk) place(n);
    });
    root.dataset.panel = !desk && current ? current : "";
    $$("[data-win-link]").forEach(a => { const n = a.dataset.winLink, on = desk ? (focus === n && !st[n].closed) : current === n; if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
    // inert background: a mobile panel owns the screen
    $("#home").inert = !desk && !!current; $(".menubar").inert = !desk && !!current;
  }
  function raise(n) { if (focus === n) return; focus = n; st[n].z = ++z; render(); }
  function pop(n) { if (calm) return; const e = el[n]; e.classList.remove("winpop"); void e.offsetWidth; e.classList.add("winpop"); }
  function openWin(n, fromHash) {
    if (!NAMES.includes(n)) return;
    if (mq.matches) { const was = st[n].closed; st[n].closed = false; focus = null; raise(n); if (was) pop(n); save(); }
    else { if (current === n) return; current = n; if (!fromHash) { pushed = true; try { location.hash = n; } catch (e) {} } render(); const b = el[n].querySelector(".wbody"); if (b) b.scrollTop = 0; try { el[n].querySelector(".wback").focus({ preventScroll: true }); } catch (e) {} }
  }
  function closeWin(n) {
    if (mq.matches) { st[n].closed = true; st[n].max = false; if (focus === n) focus = null; render(); save(); }
    else back();
  }
  function back() {
    if (!current) return;
    if (pushed) { pushed = false; history.back(); return; }
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
    const was = current; current = null; render();
    try { $(`#home [data-win-link=${was}]`).focus({ preventScroll: true }); } catch (e) {}
  }
  addEventListener("hashchange", () => {
    const n = location.hash.slice(1);
    if (mq.matches) { if (NAMES.includes(n)) openWin(n, true); return; }
    const was = current; current = NAMES.includes(n) ? n : null; if (!current) pushed = false; render();
    if (was && !current) { try { $(`#home [data-win-link=${was}]`).focus({ preventScroll: true }); } catch (e) {} }
  });
  document.addEventListener("click", e => {
    const a = e.target.closest && e.target.closest("[data-win-link]"); if (!a) return;
    e.preventDefault(); openWin(a.dataset.winLink);
  });
  NAMES.forEach(n => {
    const e = el[n], bar = e.querySelector(".wbar"), res = e.querySelector(".wres");
    e.addEventListener("pointerdown", () => { if (mq.matches && !st[n].closed) raise(n); }, true);
    e.addEventListener("animationend", ev => { if (ev.target === e) e.classList.remove("winpop"); });
    e.querySelector("[data-act=close]").addEventListener("click", () => closeWin(n));
    e.querySelector("[data-act=min]").addEventListener("click", () => closeWin(n));
    e.querySelector("[data-act=zoom]").addEventListener("click", () => { st[n].max = !st[n].max; render(); });
    e.querySelector("[data-act=back]").addEventListener("click", back);
    bar.addEventListener("dblclick", ev => { if (mq.matches && !ev.target.closest("button")) { st[n].max = !st[n].max; render(); } });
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
  addEventListener("keydown", e => { if (e.key === "Escape" && !mq.matches && current && !document.querySelector("dialog[open]") && !$("#langwrap.open")) back(); });
  let rt = 0; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(render, 80); });
  (mq.addEventListener ? mq.addEventListener.bind(mq, "change") : mq.addListener.bind(mq))(() => { pushed = false; render(); });

  load();
  const h0 = location.hash.slice(1);
  if (NAMES.includes(h0)) { if (mq.matches) { st[h0].closed = false; focus = h0; st[h0].z = ++z; } else current = h0; }
  else { focus = "discord"; st.discord.z = ++z; }
  render();
})();
