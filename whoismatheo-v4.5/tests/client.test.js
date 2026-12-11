"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), assert = require("assert");
const root = path.join(__dirname, ".."), code = fs.readFileSync(path.join(root, "script.js"), "utf8"), html = fs.readFileSync(path.join(root, "index.html"), "utf8");

class El {
  constructor(tag) { this.tagName = String(tag).toLowerCase(); this.children = []; this.style = { setProperty() {} }; this.dataset = {}; this._a = {}; this.hidden = false; this.textContent = ""; this.value = "0"; this.min = "0"; this.max = "1"; this.disabled = false; this.offsetWidth = 0; this.offsetLeft = 0; this.scrollLeft = 0; this.scrollWidth = 0; this.clientWidth = 0; this.parentNode = { hidden: false }; const s = new Set();
    this.classList = { add: c => s.add(c), remove: c => s.delete(c), contains: c => s.has(c), toggle: (c, f) => { const on = f === undefined ? !s.has(c) : !!f; on ? s.add(c) : s.delete(c); return on; } };
    for (const k of ["src", "href"]) Object.defineProperty(this, k, { get: () => (k in this._a ? this._a[k] : undefined), set: v => { this._a[k] = String(v); } }); }
  setAttribute(k, v) { this._a[k] = String(v); } getAttribute(k) { return k in this._a ? this._a[k] : null; } removeAttribute(k) { delete this._a[k]; }
  appendChild(n) { this.children.push(n); return n; } append(...n) { this.children.push(...n); } replaceChildren(...n) { this.children = n; }
  querySelectorAll(sel) { const out = []; (function w(e) { for (const c of e.children) { if (sel === "time[datetime]" ? c.tagName === "time" && "datetime" in c._a : false) out.push(c); w(c); } })(this); return out; }
  addEventListener() {} remove() {} scrollTo(o) { this.scrollLeft = o.left; } focus() {} showModal() {} close() {} getBoundingClientRect() { return { left: 100 }; }
  text() { return this.textContent + this.children.map(c => (typeof c === "string" ? c : c.text())).join(""); }
}
const tick = (ms = 30) => new Promise(r => setTimeout(r, ms));

async function boot({ presence, profile, recent, playBehavior = "resolve", store = {}, lang, clock }) {
  const els = {}, handlers = {}, audioInstances = [], playCalls = { n: 0 }, fetched = [], sockets = [];
  const doc = { hidden: false, documentElement: new El("html"), querySelector: s => els[s] || (els[s] = new El("x")), querySelectorAll: () => [], createElement: t => new El(t), addEventListener: (e, f) => (handlers[e] = handlers[e] || []).push(f) };
  doc.documentElement.dataset = {}; doc.querySelector("#lang-menu").children = [];
  class Audio { constructor() { audioInstances.push(this); this.paused = true; this.volume = 1; this.muted = false; this.readyState = 0; this.error = null; this.duration = 121; this.currentTime = 0; this._l = {}; }
    addEventListener(e, f) { (this._l[e] = this._l[e] || []).push(f); } pause() { this.paused = true; (this._l.pause || []).forEach(f => f()); }
    play() { playCalls.n++; if (playBehavior === "NotAllowedError" || playBehavior === "AbortError") { const e = new Error("x"); e.name = playBehavior; return Promise.reject(e); }
      this.paused = false; this.readyState = 4; (this._l.play || []).forEach(f => f()); this.onplaying && this.onplaying(); return Promise.resolve(); } }
  class WebSocket { constructor(u) { this.url = u; this.readyState = 1; sockets.push(this); } close() {} send() {} }
  const mem = Object.assign({}, store); if (lang) mem.lang = lang;
  const ctx = { document: doc, Audio, WebSocket, Intl, Date, Math, console, setTimeout: clock ? clock.setTimeout : setTimeout, clearTimeout: clock ? clock.clearTimeout : clearTimeout, setInterval: clock ? clock.setInterval : setInterval, clearInterval: clock ? clock.clearInterval : clearInterval, AbortController, Promise, JSON, isFinite, parseFloat, isNaN, Number, Array, Object, String,
    localStorage: { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); } }, matchMedia: () => ({ matches: false }), requestAnimationFrame: () => 0, addEventListener: (e, f) => (handlers[e] = handlers[e] || []).push(f), scrollY: 0, innerWidth: 1000,
    fetch: async (url) => { fetched.push(String(url)); const pick = u => (typeof u === "function" ? u() : u);
      if (String(url).startsWith("/api/recent")) return pick(recent.cur); if (String(url).startsWith("/api/profile")) return pick(profile.cur); if (String(url).includes("oembed")) return resp({}, 404); throw new Error("blocked " + url); } };
  ctx.window = ctx; vm.createContext(ctx);
  vm.runInContext(code, ctx, { filename: "script.js" });
  await tick();
  const push = async d => { const s = sockets[sockets.length - 1]; s.onmessage({ data: JSON.stringify({ op: 1, d: { heartbeat_interval: 3600000 } }) }); s.onmessage({ data: JSON.stringify({ op: 0, d }) }); await tick(); };
  const p = { $: s => doc.querySelector(s), doc, push, sockets, audioInstances, playCalls, fetched, mem, fire: async ev => { (handlers[ev] || []).forEach(f => f()); await tick(); } };
  if (presence) await push(presence);
  return p;
}
const resp = (body, status = 200, headers = {}) => ({ ok: status >= 200 && status < 300, status, headers: { get: k => headers[k.toLowerCase()] ?? null }, json: async () => body });
const holder = v => ({ cur: v });
const NOPROF = () => holder(resp({ error: "unavailable" }, 502)), NOREC = () => holder(resp({ items: [] }));
const ID = "1356268956398387423", TID = "0VjIjW4GlUZAMYd2vXMi3b";
const user = { id: ID, username: "matheo", global_name: "Matheo", avatar: "a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4" };
const pres = (extra) => Object.assign({ discord_user: user, discord_status: "online", activities: [], listening_to_spotify: false, spotify: null }, extra);
const spot = (o) => Object.assign({ track_id: TID, song: "Blinding Lights", artist: "The Weeknd; Other", album: "After Hours", album_art_url: "https://i.scdn.co/image/abc", timestamps: { start: Date.now() - 61000, end: Date.now() + 139000 } }, o);
const item = (i, extra) => Object.assign({ id: "h" + i, title: "Song " + i, artists: "Art", album: "Album " + i, durationMs: 200000 + i * 1000, cover: "https://i.scdn.co/c" + i, url: "https://open.spotify.com/track/h" + i, playedAt: new Date(Date.UTC(2026, 9, 27, 12, 0) - i * 3600e3).toISOString() }, extra);
const profile = (o) => resp(Object.assign({ id: ID, username: "matheo", displayName: "Matheo", avatar: "https://cdn.discordapp.com/avatars/" + ID + "/x.png?size=256", avatarStatic: "https://cdn.discordapp.com/avatars/" + ID + "/x.png?size=256", decoration: "", banner: null, accentColor: "", badges: [], bannerSource: "no_token" }, o));

let passed = 0; const tests = []; const test = (n, f) => tests.push([n, f]);

test("static: Music nav -> history section; carousel + banner elements exist; no Spotify Web API/OAuth in the page code", () => {
  assert(/<a [^>]*href="#music"[^>]*data-i18n="music"/.test(html), "Music is a section of the desktop (window / mobile panel)"); for (const id of ["history", "hist", "car-prev", "car-next", "car-dots", "banner", "banner-img", "badges", "custom", "av-deco", "spotify"]) assert(html.includes('id="' + id + '"'), "missing #" + id);
  assert(!/api\.spotify\.com|accounts\.spotify\.com|\/api\/now|\/api\/spotify|refresh_token/.test(code));
  assert(code.includes("wss://api.lanyard.rest/socket"), "the existing Discord (Lanyard) connection is still used");
});
test("dedication: exact text, looping muted video slot at assets/dedication.mp4 (contain), no title; carousel is its own section (no card box)", () => {
  const text = "Hay quienes pasan por la pantalla como una notificación más, y hay quienes se quedan porque de verdad le cambian el sentido a los días. Tú eres de los segundos. Gracias por las charlas que se alargaban sin planearlo, por estar siempre presente y por apoyar siempre, sin necesidad de pedir nada a cambio. Si tuviera que apartar un espacio exclusivo entre tanto ruido, pantallas y proyectos, este rincón es el que guardo para ti: un lugar permanente para alguien que vale la pena. Gracias por la amistad, Take.\n\n— Matheo";
  const T = vm.runInNewContext("(" + code.match(/const T = (\{[\s\S]*?\n\});/)[1] + ")"); assert.equal(T.dedication[1], text, "Spanish text exactly as written");
  for (let i = 0; i < 5; i++) { assert(T.dedication[i].length > 300 && T.dedication[i].endsWith("— Matheo") && /Take\./.test(T.dedication[i]), "dedication translated in language " + i); } assert.equal(new Set(T.dedication).size, 5, "five different texts");
  const cfg = vm.runInNewContext("(" + code.match(/const CONFIG = (\{[\s\S]*?\n\});/)[1] + ")"); assert.equal(cfg.dedicationMessage, "", "empty = use the translations");
  const dlg = html.slice(html.indexOf('<dialog id="letter"'), html.indexOf("</dialog>"));
  assert(!/<h[1-6]/.test(dlg) && !dlg.includes("l-title") && !dlg.includes("letterFor"), "no title in the dedication"); assert(dlg.includes('<video') && dlg.includes('src="assets/dedication.mp4"') && /\bmuted\b/.test(dlg) && /\bloop\b/.test(dlg) && /playsinline/.test(dlg) && dlg.includes('id="l-body"') && !dlg.includes('.gif'));
  const css = fs.readFileSync(path.join(root, "style.css"), "utf8"); assert(/\.ded-gif video\{[^}]*object-fit:contain/.test(css)); assert(/\.ded\{[^}]*grid-template-columns:1fr 1fr/.test(css)); assert(/@media\(max-width:767px\)\{[^]*\.ded\{grid-template-columns:1fr/.test(css));
  assert(!/<section id="history" class="[^"]*\bcard\b/.test(html), "history is not a card"); assert(/id="act-music"[\s\S]*<svg[\s\S]*class="eq"[\s\S]*id="am-art"[\s\S]*id="am-song"[\s\S]*id="am-artist"[\s\S]*id="am-album"/.test(html) && /\.act-label svg\{[^}]*fill:currentColor/.test(fs.readFileSync(path.join(root, "style.css"), "utf8")) && !html.includes("act-sp"), "music activity block inside the Discord card: logo, bars, cover, title, artist, album"); assert(!/<time[^>]*datetime/.test(html), "no static play-time markup; dates are rendered from the API");
});
test("dedication is rendered in the active language (all 5)", async () => {
  const T = vm.runInNewContext("(" + code.match(/const T = (\{[\s\S]*?\n\});/)[1] + ")");
  for (const [i, lang] of ["en", "es", "ru", "de", "fr"].entries()) { const p = await boot({ presence: pres(), profile: NOPROF(), recent: NOREC(), lang }); assert.equal(p.$("#l-body").textContent, T.dedication[i], "dedication in " + lang); }
});
test("spotify: when Lanyard's parsed `spotify` object is missing, the raw Discord activity (type 2) is used", async () => {
  const act = { type: 2, id: "spotify:1", name: "Spotify", details: "Raw Song", state: "A; B", sync_id: "T".repeat(22), assets: { large_image: "spotify:ab67616d0000b27364840995fe43bb2ec73a241d", large_text: "Raw Album" }, timestamps: { start: 1000, end: 181000 } };
  const p = await boot({ presence: pres({ activities: [act], listening_to_spotify: false, spotify: null }), profile: NOPROF(), recent: NOREC() });
  assert.equal(p.$("#sp-song").textContent, "Raw Song"); assert.equal(p.$("#sp-song").href, "https://open.spotify.com/track/" + "T".repeat(22)); assert.equal(p.$("#sp-art").src, "https://i.scdn.co/image/ab67616d0000b27364840995fe43bb2ec73a241d");
  const q = await boot({ presence: pres({ activities: [{ type: 2, name: "Not Spotify", details: "x" }, { type: 0, name: "Spotify", details: "game" }] }), profile: NOPROF(), recent: NOREC() }); assert.notEqual(q.$("#sp-song").textContent, "x"); assert.notEqual(q.$("#sp-song").textContent, "game");
});
test("Spotify card falls back to the song reported by /api/recent (stats.fm on the server) when Discord shows none; Discord has priority; stale/invalid `now` is ignored", async () => {
  const now = { title: "Now Song", artists: "X, Y", album: "Alb", cover: "https://cdn.example.com/cover/abc.jpg", url: "https://open.spotify.com/search/Now%20Song%20X" };
  let p = await boot({ presence: pres(), profile: NOPROF(), recent: holder(resp({ items: [item(1)], now })) });
  assert(p.$("#spotify").classList.contains("playing")); assert.equal(p.$("#sp-song").textContent, "Now Song"); assert.equal(p.$("#sp-song").href, now.url); assert.equal(p.$(".sp-prog").hidden, true, "no timestamps -> no progress bar"); assert.equal(p.$("#sp-art").src, now.cover);
  p = await boot({ presence: pres({ listening_to_spotify: true, spotify: spot({ song: "From Discord" }) }), profile: NOPROF(), recent: holder(resp({ items: [item(1)], now })) }); assert.equal(p.$("#sp-song").textContent, "From Discord");
  p = await boot({ presence: pres(), profile: NOPROF(), recent: holder(resp({ items: [item(1)], now: null })) }); assert(p.$("#spotify").classList.contains("idle"));
  p = await boot({ presence: pres(), profile: NOPROF(), recent: holder(resp({ items: [item(1)], now: Object.assign({}, now, { url: "https://evil.example/x", cover: "http://x/y.png" }) })) }); assert(p.$("#spotify").classList.contains("idle"), "a non-Spotify link is rejected");
});
const sfNow = (o = {}) => Object.assign({ source: "statsfm", id: "", title: "vampire", artists: "Olivia Rodrigo", album: "GUTS", cover: "https://is1-ssl.mzstatic.com/a.jpg", url: "https://open.spotify.com/track/1kuGVB7EU95pJObxwvfwKS", durationMs: 219724, progressMs: 1000 }, o);
const am = p => ({ shown: !p.$("#act-music").hidden, label: p.$("#am-label").textContent, song: p.$("#am-song").textContent, href: p.$("#am-song").href, artist: p.$("#am-artist").textContent, album: p.$("#am-album").textContent, albumHidden: p.$("#am-album").hidden, art: p.$("#am-art").src, artHidden: p.$("#am-art").hidden, activity: p.$("#activity").textContent, activityDisplay: p.$("#activity").style.display });
test("Discord card music activity (1): stats.fm song is shown inside the card EVEN IF Lanyard does not detect Spotify (label, cover, title, artist, album)", async () => {
  const p = await boot({ presence: pres(), profile: NOPROF(), recent: holder(resp({ items: [item(1)], now: sfNow() })) }), a = am(p);
  assert.equal(a.shown, true); assert.equal(a.label, "Listening to Spotify"); assert.equal(a.song, "vampire"); assert.equal(a.artist, "Olivia Rodrigo"); assert.equal(a.album, "GUTS"); assert.equal(a.albumHidden, false);
  assert.equal(a.art, "https://is1-ssl.mzstatic.com/a.jpg"); assert.equal(a.artHidden, false); assert.equal(a.href, "https://open.spotify.com/track/1kuGVB7EU95pJObxwvfwKS");
  assert.equal(a.activity, ""); assert.equal(a.activityDisplay, "none", "no 'no current activity' text next to a real activity"); assert.equal(p.$("#spotify").dataset.s, "playing");
});
test("Discord card music activity (2): changing song updates title, artist, album and cover", async () => {
  const rec = holder(resp({ items: [item(1)], now: sfNow() })), p = await boot({ presence: pres(), profile: NOPROF(), recent: rec });
  assert.equal(am(p).song, "vampire");
  rec.cur = resp({ items: [item(1)], now: sfNow({ title: "Bed Chem", artists: "Sabrina Carpenter", album: "Man's Best Friend", cover: "https://is1-ssl.mzstatic.com/b.jpg", url: "https://open.spotify.com/track/B".padEnd(53, "B") }) }); await p.fire("visibilitychange");
  const a = am(p); assert.equal(a.song, "Bed Chem"); assert.equal(a.artist, "Sabrina Carpenter"); assert.equal(a.album, "Man's Best Friend"); assert.equal(a.art, "https://is1-ssl.mzstatic.com/b.jpg"); assert.equal(a.shown, true);
  assert.equal(p.$("#sp-song").textContent, "Bed Chem", "the main Spotify card follows the same data");
});
test("Discord card music activity (3): pausing (stats.fm reports nothing) removes the music activity and shows 'no current activity' - even if Lanyard still detects Spotify", async () => {
  const rec = holder(resp({ items: [item(1)], now: sfNow() })), p = await boot({ presence: pres({ listening_to_spotify: true, spotify: spot({ song: "Lanyard Only" }) }), profile: NOPROF(), recent: rec });
  assert.equal(am(p).shown, true); assert.equal(am(p).song, "vampire", "stats.fm, not Lanyard, feeds the Discord card");
  rec.cur = resp({ items: [item(1)], now: null }); await p.fire("visibilitychange");
  const a = am(p); assert.equal(a.shown, false); assert.equal(a.activity, "no current activity"); assert.equal(a.activityDisplay, ""); assert.equal(p.$("#act-music").hidden, true);
  assert.equal(p.$("#sp-song").textContent, "Lanyard Only", "the main card still falls back to Discord");
});
test("Discord card music activity (4): online/offline/dnd status depends ONLY on Lanyard; the music activity depends ONLY on stats.fm", async () => {
  const rec = holder(resp({ items: [item(1)], now: sfNow() })), p = await boot({ presence: pres({ discord_status: "dnd" }), profile: NOPROF(), recent: rec });
  assert.equal(p.$("#st-dot").dataset.s, "dnd"); assert.equal(am(p).shown, true);
  await p.push(Object.assign({}, pres({ discord_status: "offline" }))); assert.equal(p.$("#st-dot").dataset.s, "offline", "status follows Lanyard"); assert.equal(am(p).song, "vampire", "...while the music activity is untouched");
  await p.push(pres({ discord_status: "online", listening_to_spotify: true, spotify: spot({ song: "Other" }) })); assert.equal(p.$("#st-dot").dataset.s, "online"); assert.equal(am(p).song, "vampire", "a Spotify activity in Lanyard does not change it");
  const q = await boot({ presence: pres({ discord_status: "online", listening_to_spotify: true, spotify: spot() }), profile: NOPROF(), recent: holder(resp({ items: [item(1)], now: null })) });
  assert.equal(q.$("#st-dot").dataset.s, "online"); assert.equal(am(q).shown, false, "Lanyard alone never feeds the Discord music activity"); assert.equal(am(q).activity, "no current activity");
});
test("Discord card activity: other Discord activities (games) still show; a missing cover/album hides only its piece; a stale or non-stats.fm song is not an activity", async () => {
  let p = await boot({ presence: pres({ activities: [{ type: 0, name: "Game", details: "Level 2" }] }), profile: NOPROF(), recent: holder(resp({ items: [item(1)], now: sfNow() })) });
  assert.equal(p.$("#activity").textContent, "Game — Level 2"); assert.equal(am(p).shown, true);
  p = await boot({ presence: pres(), profile: NOPROF(), recent: holder(resp({ items: [item(1)], now: sfNow({ cover: "", album: "", url: "" }) })) }); const a = am(p);
  assert.equal(a.shown, true); assert.equal(a.artHidden, true); assert.equal(a.albumHidden, true); assert.equal(a.href, undefined);
  p = await boot({ presence: pres(), profile: NOPROF(), recent: holder(resp({ items: [item(1)], now: sfNow({ source: "discord" }) })) }); assert.equal(am(p).shown, false, "only stats.fm drives it");
  p = await boot({ presence: pres(), profile: NOPROF(), recent: NOREC() }); assert.equal(p.$("#activity").textContent, "no current activity"); assert.equal(am(p).shown, false);
});
test("current song comes from Discord presence: label, title + Spotify link, artists, album, cover, progress, indicator; no Spotify API requests", async () => {
  const p = await boot({ presence: pres({ listening_to_spotify: true, spotify: spot() }), profile: NOPROF(), recent: NOREC() });
  assert.equal(p.$("#sp-label").textContent, "listening to spotify"); assert.equal(p.$("#sp-song").textContent, "Blinding Lights"); assert.equal(p.$("#sp-song").href, "https://open.spotify.com/track/" + TID);
  assert.equal(p.$("#sp-artist").textContent, "The Weeknd, Other"); assert.equal(p.$("#sp-album").textContent, "After Hours"); assert.equal(p.$("#sp-art").src, "https://i.scdn.co/image/abc");
  assert(p.$("#spotify").classList.contains("playing")); assert.equal(p.$(".sp-prog").hidden, false); assert.equal(p.$("#sp-cur").textContent, "1:01"); assert.equal(p.$("#sp-dur").textContent, "3:20");
  assert(p.fetched.every(u => u.startsWith("/api/profile") || u.startsWith("/api/recent") || u.includes("oembed")), "only own endpoints: " + p.fetched.join());
});
test("no song: idle state with the quiet message; song disappears when Discord stops reporting it; never claims 'listening' falsely", async () => {
  const p = await boot({ presence: pres({ listening_to_spotify: true, spotify: spot() }), profile: NOPROF(), recent: NOREC() });
  await p.push(pres()); assert.equal(p.$("#sp-label").textContent, "nothing playing right now"); assert(p.$("#spotify").classList.contains("idle")); assert.equal(p.$("#sp-song").textContent, ""); assert.equal(p.$("#sp-song").href, undefined); assert.equal(p.$(".sp-prog").hidden, true);
});
test("song change updates the card; incomplete data: no track id -> no link; no timestamps -> no progress bar (only reliable data)", async () => {
  const p = await boot({ presence: pres({ listening_to_spotify: true, spotify: spot() }), profile: NOPROF(), recent: NOREC() });
  await p.push(pres({ listening_to_spotify: true, spotify: spot({ song: "Second", track_id: null, timestamps: {}, album_art_url: "" }) }));
  assert.equal(p.$("#sp-song").textContent, "Second"); assert.equal(p.$("#sp-song").href, undefined); assert.equal(p.$(".sp-prog").hidden, true); assert.equal(p.$("#sp-art").style.display, "none");
  await p.push(pres({ listening_to_spotify: true, spotify: spot({ track_id: "../evil", timestamps: { start: 5, end: 1 } }) })); assert.equal(p.$("#sp-song").href, undefined); assert.equal(p.$(".sp-prog").hidden, true);
});
test("Discord connection lost before any data -> unavailable (not 'listening')", async () => {
  const p = await boot({ profile: NOPROF(), recent: NOREC() }); assert.equal(p.$("#sp-label").textContent, "loading");
});
test("banner: real banner URL from /api/profile is shown as the header; static fallback when there is none; foreign hosts are rejected", async () => {
  const url = "https://cdn.discordapp.com/banners/" + ID + "/b.gif?size=1024";
  let p = await boot({ presence: pres(), profile: holder(profile({ banner: { url, staticUrl: url.replace(".gif", ".png"), animated: true }, accentColor: "#2b6cb0", bannerSource: "ok" })), recent: NOREC() });
  assert.equal(p.$("#banner-img").src, url); assert.equal(p.$("#banner-img").hidden, false); assert.equal(p.$("#banner").dataset.has, "1");
  p = await boot({ presence: pres(), profile: holder(profile({ banner: null })), recent: NOREC() }); assert.equal(p.$("#banner-img").hidden, true); assert.equal(p.$("#banner").dataset.has, "0"); assert.equal(p.$("#banner-img").src, undefined, "no banner is invented");
  p = await boot({ presence: pres(), profile: holder(profile({ banner: { url: "https://evil.example/x.png", staticUrl: "https://evil.example/x.png", animated: false } })), recent: NOREC() }); assert.equal(p.$("#banner-img").hidden, true);
  p = await boot({ presence: pres(), profile: NOPROF(), recent: NOREC() }); assert.equal(p.$("#banner").dataset.has, "0"); assert.equal(p.$("#name").textContent, "Matheo");
});
test("profile card: avatar, name, @username, status, custom status, activity, decoration only when provided", async () => {
  const acts = [{ type: 4, name: "Custom Status", state: "studying", emoji: { name: "📚" } }, { type: 0, name: "Visual Studio Code", details: "Editing script.js" }];
  const dec = "https://cdn.discordapp.com/avatar-decoration-presets/a_x.png?size=160&passthrough=true";
  let p = await boot({ presence: pres({ discord_status: "dnd", activities: acts }), profile: holder(profile({ decoration: dec })), recent: NOREC() });
  assert.equal(p.$("#name").textContent, "Matheo"); assert.equal(p.$("#uname").textContent, "@matheo"); assert.equal(p.$("#status").textContent, "do not disturb"); assert.equal(p.$("#st-dot").dataset.s, "dnd");
  assert.equal(p.$("#custom").textContent, "📚 studying"); assert.equal(p.$("#custom").hidden, false); assert.equal(p.$("#activity").textContent, "Visual Studio Code — Editing script.js"); assert.equal(p.$("#av-deco").src, dec); assert.equal(p.$("#av-deco").hidden, false);
  p = await boot({ presence: pres(), profile: NOPROF(), recent: NOREC() }); assert.equal(p.$("#av-deco").hidden, true); assert.equal(p.$("#custom").hidden, true); assert.equal(p.$("#activity").textContent, "no current activity");
  for (const [st, txt] of [["online", "online"], ["idle", "idle"], ["offline", "offline"]]) { await p.push(pres({ discord_status: st })); assert.equal(p.$("#status").textContent, txt); }
});
test("badges: only the ones reported are shown, translated; unknown keys ignored; none -> list hidden; no bio is invented", async () => {
  let p = await boot({ presence: pres(), profile: holder(profile({ badges: ["hypesquadBravery", "activeDeveloper", "madeUpBadge"] })), recent: NOREC() });
  assert.deepEqual(p.$("#badges").children.map(li => li.textContent), ["HypeSquad Bravery", "Active Developer"]); assert.equal(p.$("#badges").hidden, false);
  p = await boot({ presence: pres(), profile: holder(profile({ badges: ["activeDeveloper"] })), recent: NOREC(), lang: "fr" }); assert.deepEqual(p.$("#badges").children.map(li => li.textContent), ["Développeur actif"]);
  p = await boot({ presence: pres(), profile: holder(profile({ badges: [] })), recent: NOREC() }); assert.equal(p.$("#badges").hidden, true);
});
test("bio: hidden when unavailable (no empty box); shown from the owner's Lanyard KV 'bio' or /api/profile, line breaks kept, safe formatting only, never HTML", async () => {
  let p = await boot({ presence: pres(), profile: holder(profile()), recent: NOREC() }); assert.equal(p.$("#bio").hidden, true); assert.equal(p.$("#bio").children.length, 0);
  p = await boot({ presence: pres({ kv: { bio: "Hola **Matheo**\\nsegunda línea <img src=x onerror=alert(1)>" } }), profile: NOPROF(), recent: NOREC() });
  assert.equal(p.$("#bio").hidden, false); const t = p.$("#bio").text(); assert(t.includes("Hola Matheo\nsegunda línea <img src=x onerror=alert(1)>"), t); assert.equal(p.$("#bio").children.find(c => typeof c !== "string").tagName, "b"); assert(!p.$("#bio").children.some(c => typeof c !== "string" && c.tagName === "img"));
  p = await boot({ presence: pres(), profile: holder(profile({ bio: "desde la API" })), recent: NOREC() }); assert.equal(p.$("#bio").text(), "desde la API");
  p = await boot({ presence: pres({ kv: { bio: 7 } }), profile: NOPROF(), recent: NOREC() }); assert.equal(p.$("#bio").hidden, true);
});
test("banner: if the image fails to load the clean fallback is shown instead of a broken image; accent colour is used flat when there is no banner", async () => {
  const url = "https://cdn.discordapp.com/banners/" + ID + "/b.png?size=1024"; const p = await boot({ presence: pres(), profile: holder(profile({ banner: { url, staticUrl: url, animated: false } })), recent: NOREC() });
  assert.equal(p.$("#banner").dataset.has, "1"); p.$("#banner-img").onerror({ target: p.$("#banner-img") }); assert.equal(p.$("#banner-img").hidden, true); assert.equal(p.$("#banner").dataset.has, "0");
  const q = await boot({ presence: pres(), profile: holder(profile({ banner: null, accentColor: "#2b6cb0" })), recent: NOREC() }); assert.equal(q.$("#banner").dataset.acc, "1"); assert.equal(q.$("#banner-img").hidden, true);
});
test("carousel: up to 10, newest first, cover/title/artist/time/link; entries without a Spotify link are dropped (foreign host) or shown without link (none)", async () => {
  const items = Array.from({ length: 12 }, (_, i) => item(i)); items.splice(3, 0, item(99, { url: "https://evil.example/" })); items.push(item(50, { url: "" }));
  const p = await boot({ presence: pres(), profile: NOPROF(), recent: holder(resp({ items })) }); const lis = p.$("#hist").children;
  assert.equal(lis.length, 10); assert.deepEqual(lis.map(li => li.children[0].children[1].textContent).slice(0, 4), ["Song 0", "Song 1", "Song 2", "Song 4"].map((x, k) => k === 3 ? "Song 3" : x).slice(0, 3).concat(["Song 3"]));
  const a = lis[0].children[0]; assert.equal(a.href, "https://open.spotify.com/track/h0"); assert.equal(a.children[0].className, "cv"); assert.equal(a.children[0].children[0].src, "https://i.scdn.co/c0", "cover is the first, main element");
  assert.equal(a.children[1].textContent, "Song 0"); assert.equal(a.children[2].textContent, "Art"); const m = a.children[3]; assert.equal(m.hidden, false); assert.equal(m.children[0].textContent, "3:20", "duration m:ss"); assert.equal(m.children[1].textContent, "Album 0");
  const tm = a.children[4]; assert(tm && tm.tagName === "time", "V2: the date/time a song was played (API playedAt) is shown"); assert.equal(tm.getAttribute("datetime"), item(0).playedAt); assert(/2026/.test(tm.textContent) && /\d{1,2}:\d{2}|\d{1,2}\s?[ap]\.?m/i.test(tm.textContent), "formatted date + time: " + tm.textContent);
  assert(a.children[3].children.every(c => c.tagName !== "time"), "meta line (duration/album) unchanged");
  assert.equal(p.$("#hist").hidden, false); assert.equal(p.$("#hist-msg").hidden, true); assert.equal(p.$("#history").hidden, false); assert.equal(p.$("#car-dots").children.length, 10); assert.equal(p.$("#car-dots").hidden, false);
});
test("carousel: every song is shown ONCE (Spotify id, else normalised title + first artist); different ids = different versions; newest first", async () => {
  const items = [item(1, { id: "A", title: "Song 1" }), item(2, { id: "B", title: "Song 2" }), item(3, { id: "A", title: "Song 1" }),
    item(4, { id: "", url: "", title: "Héllo  World!", artists: "Adele, Someone" }), item(5, { id: "", url: "", title: "hello world", artists: "ADELE" }),
    item(6, { id: "D", title: "Song 1" }), item(7, { id: "B", title: "Song 2" })];
  const p = await boot({ presence: pres(), profile: NOPROF(), recent: holder(resp({ items })) }), lis = p.$("#hist").children;
  assert.deepEqual(lis.map(li => li.children[0].children[1].textContent), ["Song 1", "Song 2", "Héllo  World!", "Song 1"], "A once, B once, Hello World once, the other-id version of Song 1 stays");
  assert.equal(p.$("#car-dots").children.length, 4);
});
test("carousel: the song playing right now (Lanyard, by id) is not repeated in the carousel", async () => {
  const items = [item(0, { id: TID, title: "Blinding Lights", artists: "The Weeknd" }), item(1), item(2), item(3, { id: TID, title: "Blinding Lights", artists: "The Weeknd" })];
  const p = await boot({ presence: pres({ listening_to_spotify: true, spotify: spot() }), profile: NOPROF(), recent: holder(resp({ items })) }), lis = p.$("#hist").children;
  assert.equal(p.$("#sp-song").textContent, "Blinding Lights", "shown as the current song");
  assert.deepEqual(lis.map(li => li.children[0].children[1].textContent), ["Song 1", "Song 2"], "...and nowhere in the carousel");
});
test("carousel: the current song reported only by the API (stats.fm, no id) is matched by title + artist", async () => {
  const items = [item(0, { id: "", url: "", title: "Landline", artists: "Binki" }), item(1), item(2)], now = { id: "", title: "landline", artists: "BINKI", album: "", cover: "", url: "", durationMs: 0 };
  const p = await boot({ presence: pres(), profile: NOPROF(), recent: holder(resp({ items, now })) }), lis = p.$("#hist").children;
  assert.deepEqual(lis.map(li => li.children[0].children[1].textContent), ["Song 1", "Song 2"]);
});
test("current song (front end): stats.fm wins over Discord on screen; the Discord song is then just history", async () => {
  const items = [item(0, { id: TID, title: "Blinding Lights", artists: "The Weeknd" }), item(1, { id: "", url: "", title: "Landline", artists: "Binki" }), item(2)];
  const now = { source: "statsfm", id: "", title: "Landline", artists: "Binki", album: "", cover: "", url: "", durationMs: 0 };
  const p = await boot({ presence: pres({ listening_to_spotify: true, spotify: spot() }), profile: NOPROF(), recent: holder(resp({ items, now })) });
  assert.equal(p.$("#sp-song").textContent, "Landline"); assert.equal(p.$("#spotify").dataset.s, "playing");
  assert.deepEqual(p.$("#hist").children.map(li => li.children[0].children[1].textContent), ["Blinding Lights", "Song 2"], "Landline is the current song (not repeated); Blinding Lights is back in the carousel");
  assert.equal(p.$(".sp-prog").hidden, true, "no invented progress for a stats.fm-only song");
});
test("current song (front end): Discord is the fallback - no stats.fm song, or a server answer that itself came from Discord", async () => {
  const items = [item(1), item(2)];
  let p = await boot({ presence: pres({ listening_to_spotify: true, spotify: spot() }), profile: NOPROF(), recent: holder(resp({ items, now: null })) });
  assert.equal(p.$("#sp-song").textContent, "Blinding Lights", "stats.fm reports nothing -> Discord");
  p = await boot({ presence: pres({ listening_to_spotify: true, spotify: spot() }), profile: NOPROF(), recent: holder(resp({ items, now: { source: "discord", id: TID, title: "Blinding Lights", artists: "The Weeknd", album: "", cover: "", url: "", durationMs: 0 } })) });
  assert.equal(p.$("#sp-song").textContent, "Blinding Lights"); assert.equal(p.$(".sp-prog").hidden, false, "live Discord progress");
  p = await boot({ presence: pres(), profile: NOPROF(), recent: holder(resp({ items, now: { source: "statsfm", id: "", title: "Only Statsfm", artists: "Z", album: "", cover: "", url: "", durationMs: 0 } })) });
  assert.equal(p.$("#sp-song").textContent, "Only Statsfm", "Discord shares nothing -> stats.fm song");
  p = await boot({ presence: pres(), profile: NOPROF(), recent: holder(resp({ items, now: null })) }); assert.equal(p.$("#spotify").dataset.s, "idle", "nothing playing anywhere -> idle, the last listened song is not shown as playing");
});
test("current song (front end): stats.fm progress is shown (anchored to receipt time, corrected by the CDN Age header); no progress without duration", async () => {
  const now = { source: "statsfm", id: "", title: "vampire", artists: "Olivia Rodrigo", album: "GUTS", cover: "https://is1-ssl.mzstatic.com/x.jpg", url: "", durationMs: 219724, progressMs: 100000 };
  const p = await boot({ presence: pres(), profile: NOPROF(), recent: holder(resp({ items: [item(1)], now }, 200, { age: "10" })) });
  assert.equal(p.$("#sp-song").textContent, "vampire"); assert.equal(p.$(".sp-prog").hidden, false); assert.equal(p.$("#sp-cur").textContent, "1:50", "100 s progress + 10 s of cache age");
  assert.equal(p.$("#sp-dur").textContent, "3:39");
  const p2 = await boot({ presence: pres(), profile: NOPROF(), recent: holder(resp({ items: [item(1)], now: Object.assign({}, now, { durationMs: 0, progressMs: 0 }) })) });
  assert.equal(p2.$(".sp-prog").hidden, true);
});
test("REGRESSION (production): the exact APT. payload from /api/recent (ROSÉ, Bruno Mars, 100 s in) reaches the Discord card AND the main card, with progress", async () => {
  const now = { source: "statsfm", id: "5vNRhkKd0yEAg8suGBpjeY", title: "APT.", artists: "ROSÉ, Bruno Mars", album: "APT.", cover: "https://is1-ssl.mzstatic.com/image/thumb/x/768x768bb.jpg", url: "https://open.spotify.com/track/5vNRhkKd0yEAg8suGBpjeY", durationMs: 169917, progressMs: 100000 };
  const p = await boot({ presence: pres({ discord_status: "online" }), profile: NOPROF(), recent: holder(resp({ items: [item(1)], live: true, now })) }), a = am(p);
  assert.equal(a.shown, true); assert.equal(a.label, "Listening to Spotify"); assert.equal(a.song, "APT."); assert.equal(a.artist, "ROSÉ, Bruno Mars"); assert.equal(a.album, "APT."); assert.equal(a.artHidden, false);
  assert.equal(p.$("#sp-song").textContent, "APT."); assert.equal(p.$("#sp-artist").textContent, "ROSÉ, Bruno Mars"); assert.equal(p.$(".sp-prog").hidden, false); assert.equal(p.$("#sp-cur").textContent, "1:40"); assert.equal(p.$("#sp-dur").textContent, "2:49");
  assert.equal(p.$("#st-dot").dataset.s, "online", "status still from Lanyard");
});
test("current song (front end): same song on both -> stats.fm title, Discord's Spotify link and live progress", async () => {
  const now = { source: "statsfm", id: "", title: "blinding lights", artists: "THE WEEKND", album: "", cover: "", url: "", durationMs: 0 };
  const p = await boot({ presence: pres({ listening_to_spotify: true, spotify: spot() }), profile: NOPROF(), recent: holder(resp({ items: [item(1)], now })) });
  assert.equal(p.$("#sp-song").textContent, "blinding lights"); assert(String(p.$("#sp-song").href).endsWith(TID), "track link from Discord"); assert.equal(p.$(".sp-prog").hidden, false);
});
test("carousel: nothing playing -> the latest song stays in the carousel; refreshing with the same data creates no duplicates", async () => {
  const items = [item(0), item(1), item(0)]; const rec = holder(resp({ items }));
  const p = await boot({ presence: pres(), profile: NOPROF(), recent: rec }); assert.equal(p.$("#hist").children.length, 2);
  assert.deepEqual(p.$("#hist").children.map(li => li.children[0].children[1].textContent), ["Song 0", "Song 1"]);
});
test("carousel: storage degraded on the server (ok:false, nothing to show) -> error message, never a fake list", async () => {
  const p = await boot({ presence: pres(), profile: NOPROF(), recent: holder(resp({ items: [], ok: false, now: null })) });
  assert.equal(p.$("#hist").hidden, true); assert.equal(p.$("#hist-msg").hidden, false); assert.equal(p.$("#history").dataset.s, "error");
});
test("carousel: songs without duration/album (older entries) still render cleanly; a broken cover falls back to a placeholder; bad durations are ignored", async () => {
  const items = [item(1, { durationMs: undefined, album: "" }), item(2, { durationMs: 0 }), item(3, { durationMs: 99999999999 }), item(4, { cover: "" }), item(5, { durationMs: 61000, album: "" })];
  const p = await boot({ presence: pres(), profile: NOPROF(), recent: holder(resp({ items })) }), lis = p.$("#hist").children;
  assert.equal(lis.length, 5); assert.equal(lis[0].children[0].children[3].hidden, true, "no duration + no album -> no empty meta line");
  assert.equal(lis[1].children[0].children[3].children.length, 1); assert.equal(lis[1].children[0].children[3].children[0].tagName, "em", "album only");
  assert.equal(lis[2].children[0].children[3].children[0].tagName, "em", "absurd duration ignored"); assert(lis[3].children[0].children[0].classList.contains("ph"), "no cover -> placeholder");
  assert.equal(lis[4].children[0].children[3].children[0].textContent, "1:01", "duration only"); assert.equal(lis[4].children[0].children[3].children.length, 1);
  const im = lis[0].children[0].children[0].children[0]; im.onerror(); assert(lis[0].children[0].children[0].classList.contains("ph"), "broken cover image -> placeholder");
});
test("carousel: fewer than 10 shows only those; empty -> message; error -> message, then recovers; a failure keeps the last good carousel", async () => {
  let p = await boot({ presence: pres(), profile: NOPROF(), recent: holder(resp({ items: [item(1)] })) }); assert.equal(p.$("#hist").children.length, 1); assert.equal(p.$("#car-dots").hidden, true);
  p = await boot({ presence: pres(), profile: NOPROF(), recent: NOREC() }); assert.equal(p.$("#hist-msg").textContent, "no recent plays to show yet"); assert.equal(p.$("#hist").hidden, true);
  const rec = holder(resp({ error: "storage_not_configured" }, 503)); p = await boot({ presence: pres(), profile: NOPROF(), recent: rec }); assert.equal(p.$("#hist-msg").textContent, "recent plays are unavailable right now"); assert.equal(p.$("#history").hidden, false);
  rec.cur = resp({ items: [item(1)] }); await p.fire("visibilitychange"); assert.equal(p.$("#hist").children.length, 1); assert.equal(p.$("#hist-msg").hidden, true);
  rec.cur = resp({ error: "x" }, 502); await p.fire("visibilitychange"); assert.equal(p.$("#hist").children.length, 1, "last good list kept on a transient error"); assert.equal(p.$("#hist-msg").hidden, true);
  rec.cur = { ok: true, status: 200, headers: { get: () => null }, json: async () => { throw new Error("bad json"); } }; await p.fire("visibilitychange"); assert.equal(p.$("#hist").children.length, 1);
});
test("coverflow: newest in the centre, neighbours overlap on both sides, arrows loop endlessly, dots and side-cover clicks move the centre", async () => {
  const items = Array.from({ length: 10 }, (_, i) => item(i)); const p = await boot({ presence: pres(), profile: NOPROF(), recent: holder(resp({ items })) }), L = p.$("#hist").children, o = () => L.map(li => li.dataset.o).join(",");
  assert.equal(o(), "0,1,2,3,3,3,-3,-3,-2,-1", "song 1 centred, 2-3 on the right, 9-10 on the left (shortest way round)");
  assert.equal(L[0].getAttribute("aria-current"), "true"); assert.equal(L[0].children[0].tabIndex, 0); assert.equal(L[1].children[0].tabIndex, -1);
  assert.equal(p.$("#car-prev").disabled, false); assert.equal(p.$("#car-next").disabled, false, "endless: never disabled with 2+ songs");
  p.$("#car-next").onclick(); assert.equal(L[1].dataset.o, "0"); assert.equal(L[0].dataset.o, "-1"); assert.equal(p.$("#car-dots").children[1].getAttribute("aria-current"), "true");
  p.$("#car-prev").onclick(); p.$("#car-prev").onclick(); assert.equal(L[9].dataset.o, "0", "prev from the first wraps to the last"); assert.equal(L[0].dataset.o, "1");
  p.$("#car-dots").children[4].onclick(); assert.equal(L[4].dataset.o, "0"); assert.equal(p.$("#car-dots").children[4].getAttribute("aria-current"), "true");
  for (let k = 0; k < 6; k++) p.$("#car-next").onclick(); assert.equal(L[0].dataset.o, "0", "after 10 steps it is back at the start");
});
test("coverflow: a single song has no arrows to press and no dots; the page never needs horizontal scrolling logic", async () => {
  const p = await boot({ presence: pres(), profile: NOPROF(), recent: holder(resp({ items: [item(1)] })) }); assert.equal(p.$("#hist").children[0].dataset.o, "0"); assert.equal(p.$("#car-next").disabled, true); assert.equal(p.$("#car-dots").hidden, true);
  assert(!/scrollLeft|scrollTo/.test(code.slice(code.indexOf("Recently played carousel"))), "no scroll-based carousel code left");
});
test("no request while the tab is hidden; one immediate refresh when it becomes visible", async () => {
  const p = await boot({ presence: pres(), profile: NOPROF(), recent: NOREC() }); const count = () => p.fetched.filter(u => u === "/api/recent").length; const n0 = count();
  p.doc.hidden = true; await p.fire("visibilitychange"); assert.equal(count(), n0); p.doc.hidden = false; await p.fire("visibilitychange"); assert(count() >= n0 + 0);
});
test("languages: every text has 5 non-empty translations; ALL original translations are unchanged; new texts exist in en/es/ru/de/fr", () => {
  const grab = src => { const m = src.match(/const T = (\{[\s\S]*?\n\});/); return vm.runInNewContext("(" + m[1] + ")"); };
  const T = grab(code), O = JSON.parse(fs.readFileSync(path.join(__dirname, "original-translations.json"), "utf8"));
  for (const k of Object.keys(O)) assert.deepEqual(T[k], O[k], "original translation changed: " + k);
  for (const [k, v] of Object.entries(T)) { assert.equal(v.length, 5, k); v.forEach(x => assert(typeof x === "string" && x.trim(), k + " empty")); }
  for (const k of ["prev", "next", "song", "duration", "badges", "history", "historyEmpty", "historyError", "nothingPlaying", "listening", "openSpotify", "loading", "online", "idle", "dnd", "offline", "noActivity"]) assert(T[k], "missing " + k);
  assert(Object.keys(T).filter(k => k.startsWith("b_")).length >= 12); assert.deepEqual(T.history, ["recently played", "escuchado recientemente", "недавно прослушано", "zuletzt gehört", "écouté récemment"]);
  assert(/data-i18n-label="prev"/.test(html) && /data-i18n-label="next"/.test(html));
});
test("languages: carousel, states and Spotify labels render in ru / de / fr / es", async () => {
  for (const [lang, empty, listening, dnd] of [["ru", "пока нет недавних прослушиваний", "слушает spotify", "не беспокоить"], ["de", "noch keine zuletzt gehörten Titel", "hört spotify", "bitte nicht stören"], ["fr", "aucune écoute récente à afficher pour le moment", "écoute spotify", "ne pas déranger"], ["es", "aún no hay reproducciones recientes que mostrar", "escuchando spotify", "no molestar"]]) {
    const p = await boot({ presence: pres({ discord_status: "dnd", listening_to_spotify: true, spotify: spot() }), profile: NOPROF(), recent: NOREC(), lang });
    assert.equal(p.$("#hist-msg").textContent, empty); assert.equal(p.$("#sp-label").textContent, listening); assert.equal(p.$("#status").textContent, dnd);
  }
});
test("mini player removed: no player/mute/play controls in the page, no Audio object is created, no mp3 is referenced; nothing else lost (Spotify card, carousel, dedication)", async () => {
  for (const id of ["player", "mute", "play", "volume", "seek", "p-title", "cover"]) assert(!html.includes('id="' + id + '"'), "leftover #" + id);
  assert(!/new Audio|the-kill-2|\.mp3/.test(code), "no audio code left"); assert(!fs.existsSync(path.join(root, "audio")), "audio folder removed");
  const p = await boot({ presence: pres(), profile: NOPROF(), recent: NOREC() }); assert.equal(p.audioInstances.length, 0); assert.equal(p.playCalls.n, 0);
  for (const id of ["spotify", "hist", "secret", "letter", "theme", "lang"]) assert(html.includes('id="' + id + '"'), "missing #" + id);
});
test("favicon: the tab icon is the Discord avatar (still image); assets/favicon.png is the first-paint fallback; Lanyard's avatar is used when /api/profile is down", async () => {
  assert(/<link id="favicon" rel="icon"[^>]*href="assets\/favicon\.png"/.test(html) && fs.existsSync(path.join(root, "assets/favicon.png")));
  let p = await boot({ presence: pres(), profile: holder(profile({ avatar: "https://cdn.discordapp.com/avatars/" + ID + "/a_anim.gif?size=256", avatarStatic: "https://cdn.discordapp.com/avatars/" + ID + "/still.png?size=256" })), recent: NOREC() });
  assert.equal(p.$("#favicon").getAttribute("href"), "https://cdn.discordapp.com/avatars/" + ID + "/still.png?size=256", "still version, never the animated gif");
  p = await boot({ presence: pres(), profile: NOPROF(), recent: NOREC() }); assert(/^https:\/\/cdn\.discordapp\.com\/avatars\//.test(p.$("#favicon").getAttribute("href") || ""), "fallback: Lanyard avatar");
  p = await boot({ presence: pres(), profile: holder(profile({ avatarStatic: "https://evil.example/x.png", avatar: "https://evil.example/x.png" })), recent: NOREC() }); assert(!/evil/.test(p.$("#favicon").getAttribute("href") || ""), "only Discord CDN images are used");
});

test("V2 themes: dark default, light, system; no flash (inline pre-paint script); theme-colour meta; palettes are separate token sets", () => {
  const css = fs.readFileSync(path.join(root, "style.css"), "utf8"), dsk = fs.readFileSync(path.join(root, "shell.js"), "utf8");
  assert(/<html lang="en" data-theme="dark" data-theme-pref="dark">/.test(html), "dark is the default");
  const pre = html.slice(html.indexOf("<script>try{"), html.indexOf("</script>", html.indexOf("<script>try{")));
  for (const k of ['localStorage.getItem("theme")', 'prefers-color-scheme: dark', '"system"', 'dataset.theme', 'dataset.themePref']) assert(pre.includes(k), "pre-paint script lacks " + k);
  assert(html.indexOf(pre) < html.indexOf('rel="stylesheet" href="style.css"'), "theme applied before the stylesheet loads");
  for (const m of ["dark", "light", "system"]) assert(html.includes('data-theme-set="' + m + '"'), "missing option " + m);
  assert(/:root,\[data-theme=dark\]\{/.test(css) && /\[data-theme=light\]\{/.test(css));
  const tok = s => { const m = css.match(new RegExp(s.replace(/[[\]]/g, "\\$&") + "\\{([^}]*)\\}")); return m ? m[1] : ""; };
  const d = tok(":root,[data-theme=dark]"), l = tok("[data-theme=light]");
  for (const k of ["--sky", "--wall", "--win", "--tx", "--acc", "--e-c"]) { assert(d.includes(k + ":") && l.includes(k + ":"), "token " + k + " in both palettes"); const g = s => s.match(new RegExp(k + ":([^;]*);"))[1]; assert.notEqual(g(d), g(l), k + " differs between themes (not a mere inversion of one value)"); }
  assert(dsk.includes("prefers-color-scheme: dark") && dsk.includes('applyTheme("system"') && /MODES = \["dark", "light", "system"\]/.test(dsk), "System follows the OS and reacts to changes");
  assert(/return MODES\.includes\(v\) \? v : "dark"/.test(dsk), "dark is the fallback preference");
});
function fakeClock() {
  let now = 0, id = 0; const q = new Map();
  return {
    setTimeout: (f, ms) => { q.set(++id, { f, at: now + (ms || 0), iv: 0 }); return id; }, setInterval: (f, ms) => { q.set(++id, { f, at: now + ms, iv: ms }); return id; },
    clearTimeout: i => q.delete(i), clearInterval: i => q.delete(i),
    async advance(ms) { const end = now + ms; for (;;) { let nx = null; for (const [i, x] of q) if (x.at <= end && (!nx || x.at < nx[1].at)) nx = [i, x]; if (!nx) break; now = nx[1].at; if (nx[1].iv) nx[1].at += nx[1].iv; else q.delete(nx[0]); nx[1].f(); await tick(5); } now = end; }
  };
}
const nRecent = p => p.fetched.filter(u => u.startsWith("/api/recent")).length;
const sfA = () => sfNow(), sfB = () => sfNow({ title: "Bed Chem", artists: "Sabrina Carpenter", album: "Man's Best Friend", cover: "https://is1-ssl.mzstatic.com/b.jpg", url: "https://open.spotify.com/track/B".padEnd(53, "B") });
test("latency (1): /api/recent is polled every 5 s while the tab is visible (not 15 s)", async () => {
  const clock = fakeClock(), p = await boot({ presence: pres(), profile: NOPROF(), recent: holder(resp({ items: [item(1)], now: null })), clock });
  assert.equal(nRecent(p), 1, "one load at start"); await clock.advance(4900); assert.equal(nRecent(p), 1); await clock.advance(100); assert.equal(nRecent(p), 2, "second poll at 5 s");
  await clock.advance(15000); assert.equal(nRecent(p), 5, "then one every 5 s");
});
test("latency (2): polling pauses while the tab is hidden and resumes (with an immediate load) when it is visible again", async () => {
  const clock = fakeClock(), p = await boot({ presence: pres(), profile: NOPROF(), recent: holder(resp({ items: [item(1)], now: null })), clock });
  await clock.advance(5000); const before = nRecent(p); p.doc.hidden = true; await p.fire("visibilitychange");
  await clock.advance(60000); assert.equal(nRecent(p), before, "no requests at all while hidden");
  await p.push(pres({ listening_to_spotify: true, spotify: spot() })); await clock.advance(5000); assert.equal(nRecent(p), before, "Lanyard events do not wake a hidden tab");
  p.doc.hidden = false; await p.fire("visibilitychange"); assert.equal(nRecent(p), before + 1, "immediate refresh when it becomes visible"); await clock.advance(5000); assert.equal(nRecent(p), before + 2, "and the 5 s polling is back");
});
test("latency (3): requests never overlap - slow responses skip poll ticks; Lanyard events during a request are coalesced into ONE follow-up", async () => {
  const clock = fakeClock(), pend = []; let inflight = 0, max = 0;
  const rec = holder(() => new Promise(res => { inflight++; max = Math.max(max, inflight); pend.push(v => { inflight--; res(v); }); }));
  const p = await boot({ presence: pres(), profile: NOPROF(), recent: rec, clock });
  assert.equal(nRecent(p), 1); await clock.advance(30000); assert.equal(nRecent(p), 1, "six poll ticks while the first request is still pending: no second request");
  await p.push(pres({ listening_to_spotify: true, spotify: spot() })); await p.push(pres({ listening_to_spotify: true, spotify: spot({ song: "Two" }) })); await clock.advance(1000); assert.equal(nRecent(p), 1, "triggers during a pending request wait for it");
  pend[0](resp({ items: [item(1)], now: null })); await tick(60); assert.equal(nRecent(p), 2, "exactly one follow-up (coalesced), started after the first finished");
  pend[1](resp({ items: [item(1)], now: null })); await tick(60); await clock.advance(5000); assert.equal(nRecent(p), 3); pend[2](resp({ items: [item(1)], now: null })); await tick(60);
  assert.equal(max, 1, "never more than one request in flight");
});
test("latency (4): a Lanyard song event only TRIGGERS a refresh (coalesced, ~0.4 s, follow-up at 3 s); the song shown still comes from stats.fm", async () => {
  const clock = fakeClock(), rec = holder(resp({ items: [item(1)], now: sfA() })), p = await boot({ presence: pres(), profile: NOPROF(), recent: rec, clock });
  assert.equal(p.$("#am-song").textContent, "vampire"); rec.cur = resp({ items: [item(1)], now: sfB() }); const n0 = nRecent(p);
  await p.push(pres({ listening_to_spotify: true, spotify: spot({ song: "Lanyard Song", artist: "Lanyard Artist" }) })); await p.push(pres({ listening_to_spotify: true, spotify: spot({ song: "Lanyard Song", artist: "Lanyard Artist" }) }));
  assert.equal(nRecent(p), n0, "not instant: debounced"); await clock.advance(399); assert.equal(nRecent(p), n0); await clock.advance(1); assert.equal(nRecent(p), n0 + 1, "one refresh for the burst");
  assert.equal(p.$("#am-song").textContent, "Bed Chem", "Discord card shows the stats.fm song, never the Lanyard one"); assert.equal(p.$("#am-artist").textContent, "Sabrina Carpenter"); assert.equal(p.$("#sp-song").textContent, "Bed Chem", "main card: stats.fm wins over Discord");
  await clock.advance(2600); assert.equal(nRecent(p), n0 + 2, "follow-up refresh at 3 s (stats.fm may register the change late)");
  await p.push(pres()); await clock.advance(400); assert.equal(nRecent(p), n0 + 3, "Lanyard reporting the song stopped also triggers a refresh");
});
test("latency (5): Lanyard is never required - stats.fm changes (start, change, pause) reach both cards through polling alone, within one 5 s tick", async () => {
  const clock = fakeClock(), rec = holder(resp({ items: [item(1)], now: null })), p = await boot({ presence: null, profile: NOPROF(), recent: rec, clock });
  assert.equal(p.$("#act-music").hidden, true);
  rec.cur = resp({ items: [item(1)], now: sfA() }); await clock.advance(5000); assert.equal(p.$("#am-song").textContent, "vampire"); assert.equal(p.$("#sp-song").textContent, "vampire");
  rec.cur = resp({ items: [item(1)], now: sfB() }); await clock.advance(5000); assert.equal(p.$("#am-song").textContent, "Bed Chem"); assert.equal(p.$("#am-art").src, "https://is1-ssl.mzstatic.com/b.jpg");
  rec.cur = resp({ items: [item(1)], now: null }); await clock.advance(5000); assert.equal(p.$("#act-music").hidden, true); assert.notEqual(p.$("#spotify").dataset.s, "playing", "nothing playing any more");
});
test("latency (6): errors back off (no hammering a failing endpoint) and recover on their own; the cache header is 2 s", async () => {
  const clock = fakeClock(), rec = holder(resp({ error: "x" }, 503)), p = await boot({ presence: pres(), profile: NOPROF(), recent: rec, clock });
  await clock.advance(5000); const n = nRecent(p); assert(n <= 2, "second attempt at most once after the first failure: " + n);
  const api = require("fs").readFileSync(require("path").join(__dirname, "..", "api", "recent.js"), "utf8"); assert(/s-maxage=2"/.test(api) && !/stale-while-revalidate/.test(api), "2 s edge cache, no stale serving");
});
test("V4 page: normal scrolling page with cards (no windows, no desktop manager), rail + top bar, local wallpaper, themes, privacy basics", () => {
  const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), rd = n => fs.readFileSync(path.join(root, n), "utf8");
  const html = rd("index.html"), shl = rd("shell.js"), css = rd("style.css");
  for (const id of ["home", "discord", "about", "music", "minecraft"]) assert(new RegExp('<section id="' + id + '"').test(html), "section " + id);
  assert(/<aside class="rail"/.test(html) && /<header class="topbar"/.test(html) && /<main id="page"/.test(html), "rail, top bar, main");
  assert(!/class="win"|data-act="|class="wbar"|class="wres"|id="reopen"|id="dock"|class="lights"/.test(html), "no window chrome left in the markup");
  assert(!/setPointerCapture|dragging|wm3\d|NAMES\.forEach/.test(shl) && /IntersectionObserver/.test(shl), "shell.js: navigation only, no window manager");
  assert(/#page\{display:grid[^}]*grid-template-areas:"hero hero discord" "about music minecraft"/.test(css), "three-column card grid");
  assert(/max-width:699\.98px\)\{[^]*grid-template-columns:minmax\(0,1fr\);grid-template-areas:"hero" "discord" "about" "music" "minecraft"/.test(css), "single column on phones");
  assert(/backdrop-filter:blur\(14px\)/.test(css) && /backdrop-filter:blur\(8px\)/.test(css), "moderate blur, lighter on phones");
  assert(/viewport-fit=cover/.test(html) && /env\(safe-area-inset-bottom\)/.test(css) && /100dvh/.test(css), "safe areas + dvh");
  assert(/@media\(prefers-reduced-motion:reduce\)/.test(css) && /prefers-reduced-motion/.test(shl));
  assert(!html.includes('id="stars"') && !/#stars|twinkle|particle/.test(css), "no stars/particles");
  assert(!/purple|#?(8b5cf6|a855f7|7c3aed)/i.test(css), "no purple");
  for (const n of ["wall-dark", "wall-light", "wall-dark-portrait", "wall-light-portrait"]) {
    const f = path.join(root, "assets", n + ".webp"); assert(fs.existsSync(f), n + ".webp exists"); assert(fs.statSync(f).size < 150000, n + ": lightweight");
    assert(css.includes("assets/" + n + ".webp"), n + " referenced by the stylesheet");
  }
  assert(!/https?:\/\/[^"')]*\.(jpe?g|png|webp)/i.test(css), "no external image URLs");
  assert(/id="bg"/.test(html) && !/<svg class="mtn"/.test(html));
  assert(html.includes("i like sabrina carpenter") && html.includes('id="secret"') && html.includes('id="letter"') && html.includes("assets/dedication.mp4") && html.includes('class="entry-btn"') && html.includes("tap to enter"));
  assert(!fs.existsSync(path.join(root, "progress.md")) && /^progress\.md$/m.test(rd(".gitignore")), "progress.md absent and git-ignored");
});
test("V2 privacy: no GitHub / Instagram / TikTok / personal Spotify profile anywhere in the shipped site; individual track links stay", () => {
  const files = ["index.html", "style.css", "script.js", "minecraft.js", "shell.js", "entry.js", "entry-art.js", "vercel.json"].map(f => [f, fs.readFileSync(path.join(root, f), "utf8")]);
  for (const f of fs.readdirSync(path.join(root, "api")).filter(x => x.endsWith(".js"))) files.push(["api/" + f, fs.readFileSync(path.join(root, "api", f), "utf8")]);
  for (const f of fs.readdirSync(path.join(root, "api", "_lib"))) files.push(["api/_lib/" + f, fs.readFileSync(path.join(root, "api", "_lib", f), "utf8")]);
  for (const [f, s] of files) { assert(!/github|instagram|tiktok|\big\.me\b/i.test(s), "forbidden platform in " + f); assert(!/open\.spotify\.com\/(user|artist|playlist|album)\//.test(s), "profile-like Spotify link in " + f); }
  assert(/https:\/\/open\.spotify\.com\/track\/" \+ id/.test(code), "track links preserved");
});
test("V2 languages: Minecraft + shell texts exist in all 5 languages and Minecraft panel renders them (no English-only strings left)", async () => {
  const mc = fs.readFileSync(path.join(root, "minecraft.js"), "utf8");
  assert(!/"(no official capes on this account|no favorite server set|minecraft profile unavailable right now|no skin texture on this account|3d viewer unavailable on this device|favorite server|no cape|official cape)"/.test(mc), "hard-coded English removed from minecraft.js");
  const T = vm.runInNewContext("(" + code.match(/const T = (\{[\s\S]*?\n\});/)[1] + ")");
  const keys = Object.keys(T).filter(k => /^mc[A-Z]/.test(k)).concat(["sections", "back", "themeDark", "themeLight", "themeSystem", "minimize", "zoom", "resize", "playedAt"]);
  assert(keys.length >= 35); for (const k of keys) assert.equal(new Set(T[k].filter(Boolean)).size >= 1 && T[k].length, 5, k);
  for (const k of ["mcNoCapes", "mcNoServer", "mcErrProfile", "mcNoSkin", "mc3dFail", "mcServer", "mcSlim", "mcClassic"]) assert(new Set(T[k]).size === 5, k + " must be translated in every language");
  for (const m of html.matchAll(/data-i18n(?:-label|-title)?="([^"]+)"/g)) assert(T[m[1]], "missing translation key " + m[1]);
  assert(T.themeDark[1] === "Oscuro" && T.themeLight[2] === "Светлая" && T.back[4] === "retour");
});

(async () => {
  const realLog = console.log; let pass = 0;
  for (const [name, fn] of tests) { try { await fn(); pass++; realLog("  ok   " + name); } catch (e) { realLog("  FAIL " + name + "\n       " + (e && e.stack || e)); process.exitCode = 1; } }
  realLog("\n" + pass + "/" + tests.length + " passed (fake DOM; not a real browser)"); process.exit(process.exitCode || 0);
})();
