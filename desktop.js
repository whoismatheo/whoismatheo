/* whoismatheo — desktop environment: theme, floating windows (drag, resize with per-window limits, close/reopen).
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
  // Hard size limits in px (width, height). Desktop uses min/max as written; on phones the maxima are also capped by the viewport.
  // maxSp = Discord's taller maximum while a Spotify activity card is on screen.
  const LIM = {
    about: { min: [300, 190], max: [480, 460], mmin: [240, 150] },
    discord: { min: [330, 340], max: [440, 660], maxSp: [440, 860], mmin: [250, 220] },
    minecraft: { min: [400, 420], max: [680, 800], mmin: [260, 280] },
    music: { min: [380, 380], max: [620, 720], mmin: [250, 260] }
  };
  // initial geometry as fractions of the work area (x, y, w, h): d = desktop, p = phone portrait, l = phone landscape
  const LAYOUTS = {
    d: { discord: [.03, .09, .28, .70], about: [.255, .15, .27, .34], minecraft: [.62, .07, .35, .74], music: [.30, .52, .34, .46], z: ["discord", "about", "minecraft", "music"], focus: "about" },
    p: { about: [.04, .025, .76, .27], discord: [.2, .2, .76, .40], minecraft: [.04, .385, .82, .36], music: [.14, .625, .82, .36], z: ["about", "discord", "minecraft", "music"], focus: "music" },
    l: { about: [.02, .05, .36, .78], discord: [.2, .1, .34, .84], minecraft: [.46, .04, .3, .9], music: [.62, .12, .36, .82], z: ["about", "discord", "minecraft", "music"], focus: "music" }
  };
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const layoutOf = () => mq.matches ? "d" : innerWidth > innerHeight * 1.15 ? "l" : "p";
  let lay = layoutOf(), geo = {}, touched = {}, st = {}, z = 10, focus = null, sp = false;
  const KEY = l => "wm33-" + l;
  function ensure(l, from) {
    if (geo[l]) return;
    let saved = null; try { saved = JSON.parse(store.get(KEY(l)) || "null"); } catch (e) {}
    const ok = v => v && [v.x, v.y, v.w, v.h].every(q => typeof q === "number" && isFinite(q));
    geo[l] = {};
    NAMES.forEach(n => {
      const s = saved && saved[n], d = LAYOUTS[l][n], f = from && touched[from] && l !== "d" && from !== "d" && geo[from] && geo[from][n];
      geo[l][n] = ok(s) ? { x: s.x, y: s.y, w: s.w, h: s.h } : f ? { ...f } : { x: d[0], y: d[1], w: d[2], h: d[3] };
    });
  }
  const save = () => store.set(KEY(lay), JSON.stringify(geo[lay]));
  const area = () => { const m = $(".menubar"); const top = m ? m.offsetHeight : 40; return { W: innerWidth, H: innerHeight - top, top }; };
  const barH = n => (el[n].querySelector(".wbar") || { offsetHeight: 38 }).offsetHeight + 2;
  // limits for one window; withContent also caps the maximum height at what the content really needs (used while resizing)
  function limits(n, withContent) {
    const a = area(), L = LIM[n], phone = lay !== "d", pad = phone ? 8 : 24;
    const [mnW0, mnH0] = phone ? L.mmin : L.min, [mxW0, mxH0] = n === "discord" && sp ? L.maxSp : L.max;
    const mxW = Math.max(120, Math.min(mxW0, a.W - pad)); let mxH = Math.max(100, Math.min(mxH0, a.H - pad));
    const mnW = Math.min(mnW0, mxW); let mnH = Math.min(mnH0, mxH);
    if (withContent) { const body = el[n].querySelector(".wbody"); if (body) mxH = Math.min(mxH, Math.max(mnH, Math.ceil(body.scrollHeight) + barH(n))); }
    return { mnW, mnH, mxW, mxH };
  }
  function rect(n) {
    const a = area(), g = geo[lay][n], q = limits(n);
    const w = clamp(g.w * a.W, q.mnW, q.mxW), h = clamp(g.h * a.H, q.mnH, q.mxH);
    return { x: clamp(g.x * a.W, 0, Math.max(0, a.W - w)), y: a.top + clamp(g.y * a.H, 0, Math.max(0, a.H - h)), w, h };
  }
  function place(n) {
    const r = rect(n), e = el[n];
    e.style.setProperty("--x", Math.round(r.x) + "px"); e.style.setProperty("--y", Math.round(r.y) + "px");
    e.style.setProperty("--w", Math.round(r.w) + "px"); e.style.setProperty("--h", Math.round(r.h) + "px");
  }
  const reopen = $("#reopen");
  function render() {
    const desk = mq.matches, nl = layoutOf(); if (nl !== lay) { const from = lay; lay = nl; ensure(lay, from); }
    root.dataset.mode = desk ? "desktop" : "mobile"; root.dataset.layout = lay;
    let closed = false;
    NAMES.forEach(n => {
      const e = el[n], s = st[n];
      if (!e.classList.contains("winout")) e.dataset.state = s.vis;
      e.classList.toggle("focus", focus === n && s.vis === "open");
      e.style.zIndex = s.z;
      if (s.vis === "open") place(n); else closed = true;
    });
    if (reopen) { $$("#reopen [data-win-link]").forEach(a => { a.hidden = st[a.dataset.winLink].vis === "open"; }); reopen.hidden = !closed || desk; }
    $$("[data-win-link]").forEach(a => { const n = a.dataset.winLink; a.dataset.st = st[n].vis; if (focus === n && st[n].vis === "open") a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
  }
  function raise(n) { if (st[n].z === z && focus === n) return; focus = n; st[n].z = ++z; render(); }
  function pop(n) { if (calm) return; const e = el[n]; e.classList.remove("winpop"); void e.offsetWidth; e.classList.add("winpop"); }
  function closeWin(n) {
    const e = el[n], s = st[n]; if (s.vis !== "open") return;
    const commit = () => { e.classList.remove("winout"); s.vis = "closed"; if (focus === n) focus = null; render(); };
    if (calm) commit(); else { e.classList.add("winout"); setTimeout(commit, 170); }
  }
  function openWin(n) {
    if (!NAMES.includes(n)) return;
    const was = st[n].vis !== "open"; st[n].vis = "open"; el[n].classList.remove("winout"); focus = null; raise(n); if (was) pop(n);
  }
  // smooth constraint / growth: a short CSS transition on the box, never an abrupt jump
  const fitT = {};
  function glide(n, fn) {
    const e = el[n]; if (!calm) { e.classList.add("fit"); clearTimeout(fitT[n]); fitT[n] = setTimeout(() => e.classList.remove("fit"), 280); }
    fn(); render();
  }
  // Discord: the Spotify card (driven by the real Lanyard/API data in script.js) raises the maximum height.
  // Opening it grows the window only if its content no longer fits; closing it re-applies the normal maximum.
  function adaptDiscord(on) {
    const n = "discord", g = geo[lay][n], a = area(), q = limits(n), body = el[n].querySelector(".wbody");
    glide(n, () => {
      const card = $("#dsp"), extra = card && !card.hidden ? card.offsetHeight + (parseFloat(getComputedStyle(card).marginTop) || 0) : 0;
      const wasFit = body.scrollHeight - extra <= body.clientHeight + 1;
      if (on && st[n].vis === "open" && wasFit && body.scrollHeight > body.clientHeight + 1) { const need = Math.ceil(body.scrollHeight) + barH(n); g.h = clamp(Math.max(g.h * a.H, need), q.mnH, q.mxH) / a.H; }
      g.h = clamp(g.h * a.H, q.mnH, q.mxH) / a.H; g.w = clamp(g.w * a.W, q.mnW, q.mxW) / a.W;
      const hpx = g.h * a.H; g.y = clamp(g.y, 0, Math.max(0, (a.H - hpx) / a.H));
    });
    touched[lay] = true; save();
  }
  const dEl = el.discord;
  if (dEl) {
    sp = dEl.dataset.sp === "1";
    new MutationObserver(() => { const on = dEl.dataset.sp === "1"; if (on === sp) return; sp = on; requestAnimationFrame(() => adaptDiscord(on)); }).observe(dEl, { attributes: true, attributeFilter: ["data-sp"] });
  }
  document.addEventListener("click", e => {
    const a = e.target.closest && e.target.closest("[data-win-link]"); if (!a) return;
    e.preventDefault(); const n = a.dataset.winLink; if (st[n].vis === "open" && focus === n) return; openWin(n);
    try { history.replaceState(null, "", "#" + n); } catch (er) {}
  });
  addEventListener("hashchange", () => { const n = location.hash.slice(1); if (NAMES.includes(n)) openWin(n); });
  NAMES.forEach(n => {
    const e = el[n], bar = e.querySelector(".wbar"), res = e.querySelector(".wres");
    e.addEventListener("pointerdown", () => { if (st[n].vis === "open") raise(n); }, true);
    e.addEventListener("animationend", ev => { if (ev.target === e) e.classList.remove("winpop"); });
    e.querySelector("[data-act=close]").addEventListener("click", () => closeWin(n));
    const grips = [["n", "wr wr-n"], ["s", "wr wr-s"], ["e", "wr wr-e"], ["w", "wr wr-w"], ["nw", "wr wr-nw"], ["ne", "wr wr-ne"], ["sw", "wr wr-sw"]];
    grips.forEach(([d, c]) => { const h = document.createElement("i"); h.className = c; h.dataset.d = d; h.setAttribute("aria-hidden", "true"); e.appendChild(h); });
    res.dataset.d = "se";
    let g = null, raf = 0, lx = 0, ly = 0;
    const frame = () => {
      raf = 0; if (!g) return;
      const dx = lx - g.px, dy = ly - g.py, a = g.a, q = g.lim; let { x, y, w, h } = g.r;
      const bottomLimit = a.top + a.H;
      if (g.mode === "move") { x = clamp(x + dx, 0, a.W - w); y = clamp(y + dy, a.top, bottomLimit - h); }
      else {
        const d = g.d, right = g.r.x + g.r.w, bottom = g.r.y + g.r.h;
        if (d.includes("e")) w = clamp(g.r.w + dx, q.mnW, Math.min(q.mxW, a.W - x));
        if (d.includes("s")) h = clamp(g.r.h + dy, q.mnH, Math.min(q.mxH, bottomLimit - y));
        if (d.includes("w")) { w = clamp(g.r.w - dx, q.mnW, Math.min(q.mxW, right)); x = right - w; }
        if (d.includes("n")) { h = clamp(g.r.h - dy, q.mnH, Math.min(q.mxH, bottom - a.top)); y = bottom - h; }
      }
      g.cur = { x, y, w, h };
      e.style.setProperty("--x", Math.round(x) + "px"); e.style.setProperty("--y", Math.round(y) + "px");
      e.style.setProperty("--w", Math.round(w) + "px"); e.style.setProperty("--h", Math.round(h) + "px");
    };
    const begin = (ev, mode, d) => {
      if (ev.button > 0) return;
      const r = e.getBoundingClientRect(); e.classList.remove("fit");
      g = { mode, d, px: ev.clientX, py: ev.clientY, r: { x: r.left, y: r.top, w: r.width, h: r.height }, a: area(), lim: limits(n, mode === "resize"), id: ev.pointerId, src: ev.currentTarget };
      lx = ev.clientX; ly = ev.clientY; g.src.setPointerCapture(ev.pointerId); e.classList.add("drag"); root.classList.add("dragging"); ev.preventDefault();
    };
    const move = ev => { if (!g || ev.pointerId !== g.id) return; lx = ev.clientX; ly = ev.clientY; if (!raf) raf = requestAnimationFrame(frame); };
    const end = ev => {
      if (!g || (ev && ev.pointerId !== g.id)) return;
      if (raf) { cancelAnimationFrame(raf); frame(); }
      const c = g.cur, a = g.a; g = null; e.classList.remove("drag"); root.classList.remove("dragging");
      if (c) { const q = geo[lay][n]; q.x = c.x / a.W; q.y = (c.y - a.top) / a.H; q.w = c.w / a.W; q.h = c.h / a.H; touched[lay] = true; save(); }
    };
    bar.addEventListener("pointerdown", ev => { if (ev.target.closest("button")) return; begin(ev, "move"); });
    e.querySelectorAll(".wr, .wres").forEach(h => h.addEventListener("pointerdown", ev => begin(ev, "resize", h.dataset.d)));
    [bar, ...e.querySelectorAll(".wr, .wres")].forEach(t => { t.addEventListener("pointermove", move); t.addEventListener("pointerup", end); t.addEventListener("pointercancel", end); t.addEventListener("lostpointercapture", end); });
  });
  let rt = 0; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(render, 80); });
  (mq.addEventListener ? mq.addEventListener.bind(mq, "change") : mq.addListener.bind(mq))(render);

  ensure(lay);
  NAMES.forEach(n => { st[n] = { vis: "open", z: 1 }; });
  LAYOUTS[lay].z.forEach((n, i) => { st[n].z = i + 1; });
  const h0 = location.hash.slice(1);
  focus = NAMES.includes(h0) ? h0 : LAYOUTS[lay].focus; st[focus].z = ++z;
  render();
})();
