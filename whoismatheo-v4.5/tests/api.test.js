"use strict";
const assert = require("assert"), fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const ID = "1356268956398387423";
const REDIS = { UPSTASH_REDIS_REST_URL: "https://fake-redis.upstash.io", UPSTASH_REDIS_REST_TOKEN: "REDIS_TOKEN_secret" };
const ENVKEYS = ["UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN", "KV_REST_API_URL", "KV_REST_API_TOKEN", "DISCORD_USER_ID", "DISCORD_BOT_TOKEN", "TRACK_SECRET", "CRON_SECRET", "STATSFM_USER_ID"];

function load(name, env) {
  for (const k of Object.keys(require.cache)) if (k.startsWith(path.join(root, "api"))) delete require.cache[k];
  for (const k of ENVKEYS) delete process.env[k];
  Object.assign(process.env, env || {});
  return require(path.join(root, "api", name));
}
const J = (b, status) => new Response(JSON.stringify(b), { status: status || 200, headers: { "Content-Type": "application/json" } });
function call(handler, { method = "GET", headers = {} } = {}) {
  return new Promise(resolve => { const res = { statusCode: 200, headers: {}, setHeader(k, v) { this.headers[k.toLowerCase()] = v; }, end(b) { resolve({ status: this.statusCode, headers: this.headers, body: b || "" }); } };
    Promise.resolve(handler({ method, headers }, res)).catch(e => resolve({ status: 500, headers: {}, body: "THROW " + e.stack })); });
}

const db = { data: new Map(), fail: false };
const sp = (id, song, extra) => Object.assign({ track_id: id, song, artist: "Artist A; Artist B", album: "Alb", album_art_url: "https://i.scdn.co/image/" + id, timestamps: { start: 1_000_000, end: 1_200_000 } }, extra);
const lan = { mode: "none", spotify: null, user: { id: ID, username: "matheo", global_name: "Matheo", avatar: "a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4", public_flags: 0 }, status: 200 };
const calls = [];
function install() {
  calls.length = 0;
  global.fetch = async (url, opts) => {
    url = String(url); calls.push({ url, opts: opts || {} });
    if (url.startsWith("https://api.lanyard.rest/v1/users/")) {
      if (lan.status === 0) throw new Error("network down");
      if (lan.status !== 200) return J({ success: false }, lan.status);
      return J({ success: true, data: Object.assign({ discord_user: lan.user, discord_status: "online", activities: [], listening_to_spotify: !!lan.spotify, spotify: lan.spotify }, lan.raw || {}) });
    }
    if (url.startsWith("https://fake-redis.upstash.io")) {
      if (db.fail) throw new Error("redis down");
      assert.equal(opts.headers.Authorization, "Bearer REDIS_TOKEN_secret");
      const [c, k, v, ...rest] = JSON.parse(opts.body);
      if (c === "GET") return J({ result: db.data.has(k) ? db.data.get(k) : null });
      if (c === "SET") { if (rest.includes("NX") && db.data.has(k)) return J({ result: null }); db.data.set(k, v); return J({ result: "OK" }); }
      if (c === "DEL") { db.data.delete(k); return J({ result: 1 }); }
      throw new Error("unexpected redis command " + c);
    }
    if (url.startsWith("https://api-v2.stats.fm/api/v1/users/")) {
      if (lan.sf === "down") throw new Error("stats.fm down"); if (typeof lan.sf === "number") return J({ message: "x" }, lan.sf);
      if (lan.sf === "garbage") return new Response("<html>nope", { status: 200 });
      return J(lan.sf || { item: null });
    }
    if (url.startsWith("https://discord.com/api/v10/users/")) return lan.discordApi ? lan.discordApi(url, opts) : J({}, 401);
    throw new Error("unexpected fetch " + url);
  };
}
const reset = () => { db.data.clear(); db.fail = false; lan.spotify = null; lan.sf = null; lan.status = 200; lan.discordApi = null; lan.user = { id: ID, username: "matheo", global_name: "Matheo", avatar: "a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4", public_flags: 0 }; install(); };
const recent = async (env) => { const r = await call(load("recent.js", env || REDIS)); return Object.assign(r, { json: r.body ? JSON.parse(r.body) : null }); };
const play = async (id, song, extra) => { lan.spotify = sp(id, song, extra); return recent(); };
const ids = r => r.json.items.map(i => i.id);
const raw = () => JSON.parse(db.data.get("whoismatheo:recent-plays") || "[]");
const HIST = require("../api/_lib/history.js");

let tests = []; const test = (n, f) => tests.push([n, f]);

test("recent: storage not configured -> 200 degraded (ok:false, empty list, no ephemeral store); the live song is still reported", async () => {
  reset(); lan.spotify = sp("S".repeat(22), "Live Song"); const r = await recent({});
  assert.equal(r.status, 200); assert.deepEqual(r.json.items, []); assert.equal(r.json.ok, false);
  assert.equal(r.json.now.title, "Live Song"); assert.equal(db.data.size, 0, "nothing was stored anywhere");
});
test("recent: Redis erroring mid-flight does not break the endpoint (ok:false, now still served, no secrets in the body)", async () => {
  reset(); db.fail = true; lan.spotify = sp("T".repeat(22), "Still Live"); const r = await recent();
  assert.equal(r.status, 200); assert.equal(r.json.ok, false); assert.equal(r.json.now.title, "Still Live"); assert(!r.body.includes("REDIS_TOKEN_secret")); db.fail = false;
});
test("recent: healthy storage reports ok:true", async () => { reset(); const r = await play("H".repeat(22), "Healthy"); assert.equal(r.json.ok, true); });
test("recent: nothing playing -> 200 with an empty list (nothing invented)", async () => { reset(); const r = await recent(); assert.equal(r.status, 200); assert.deepEqual(r.json.items, []); });
test("recent: new song is recorded with title, artists, album, cover, Spotify link built from the track id (no Spotify API call)", async () => {
  reset(); const r = await play("0VjIjW4GlUZAMYd2vXMi3b", "Blinding Lights"); const i = r.json.items[0];
  assert.equal(r.status, 200); assert.equal(r.json.items.length, 1);
  assert.deepEqual(Object.keys(i).sort(), ["album", "artists", "cover", "durationMs", "id", "playedAt", "title", "url"]);
  assert.equal(i.durationMs, 200000, "track length = Discord end - start");
  assert.equal(i.title, "Blinding Lights"); assert.equal(i.artists, "Artist A, Artist B"); assert.equal(i.album, "Alb"); assert.equal(i.cover, "https://i.scdn.co/image/0VjIjW4GlUZAMYd2vXMi3b");
  assert.equal(i.url, "https://open.spotify.com/track/0VjIjW4GlUZAMYd2vXMi3b"); assert(!isNaN(new Date(i.playedAt)));
  assert(calls.every(c => !/spotify\.com\/v1|accounts\.spotify/.test(c.url)), "no Spotify Web API / OAuth call");
  assert(!JSON.stringify(r.json).includes("REDIS_TOKEN_secret"));
});
test("recent: records the song from the raw Discord activity when Lanyard's parsed spotify object is missing (and ignores look-alikes)", async () => {
  reset(); const id = "R".repeat(22);
  lan.raw = { activities: [{ type: 2, id: "spotify:1", name: "Spotify", details: "Raw Song", state: "X; Y", sync_id: id, assets: { large_image: "spotify:ab67616d0000b27364840995fe43bb2ec73a241d", large_text: "Raw Album" }, timestamps: { start: 5_000, end: 125_000 } }], listening_to_spotify: false, spotify: null };
  let r = await recent(); assert.equal(r.json.items.length, 1); const i = r.json.items[0]; assert.equal(i.title, "Raw Song"); assert.equal(i.artists, "X, Y"); assert.equal(i.album, "Raw Album"); assert.equal(i.url, "https://open.spotify.com/track/" + id); assert.equal(i.cover, "https://i.scdn.co/image/ab67616d0000b27364840995fe43bb2ec73a241d"); assert.equal(i.durationMs, 120000);
  lan.raw = { activities: [{ type: 0, name: "Spotify", details: "game" }, { type: 2, name: "YouTube Music", details: "nope" }], listening_to_spotify: false, spotify: null }; r = await recent(); assert.equal(r.json.items.length, 1, "look-alikes are not recorded");
  lan.raw = null;
});
const SPID = "1kuGVB7EU95pJObxwvfwKS", DEFAULT_SF = "314o3hxbydynxroslfbekhsg3gv4";
const sfItem = o => { o = o || {}; return { item: Object.assign({ date: new Date().toISOString(), isPlaying: true, progressMs: 60000, deviceName: "x", platform: "SPOTIFY", track: Object.assign({ id: 7, name: "vampire", durationMs: 219724, explicit: true, spotifyPopularity: 80, artists: [{ id: 1, name: "Olivia Rodrigo", image: "https://i.scdn.co/artist" }], albums: [{ id: 2, name: "GUTS", image: "https://is1-ssl.mzstatic.com/image/thumb/x/768x768bb.jpg" }], externalIds: { spotify: [SPID], appleMusic: ["1"] } }, o.track || {}) }, o.item || {}) }; };
const sfSet = o => { lan.sf = sfItem(o); };
const sfCalls = () => calls.filter(c => c.url.startsWith("https://api-v2.stats.fm/"));
const D = "D".repeat(22), srcOf = r => r.json.now && r.json.now.source;
test("recent: edge cache is 2 s with no stale serving (low latency), also for errors", async () => {
  reset(); sfSet(); let r = await recent(); assert.equal(r.headers["cache-control"], "public, max-age=0, s-maxage=2");
  reset(); lan.sf = "down"; lan.status = 0; r = await recent(); assert.equal(r.headers["cache-control"], "public, max-age=0, s-maxage=2");
});
test("stats.fm: the playing song is recorded (title, artists, album, ALBUM cover, Spotify id/link, duration) and returned as `now` with progress", async () => {
  reset(); sfSet(); const r = await recent(); const i = r.json.items[0];
  assert.equal(r.json.items.length, 1); assert.equal(i.title, "vampire"); assert.equal(i.artists, "Olivia Rodrigo"); assert.equal(i.album, "GUTS"); assert.equal(i.id, SPID); assert.equal(i.url, "https://open.spotify.com/track/" + SPID); assert.equal(i.durationMs, 219724);
  assert(i.cover.startsWith("https://is1-ssl.mzstatic.com/"), "cover comes from track.albums[0].image (there is no track.image)");
  const n = r.json.now; assert.equal(n.source, "statsfm"); assert.equal(n.title, "vampire"); assert.equal(n.durationMs, 219724); assert(n.progressMs >= 60000 && n.progressMs < 63000, "progress " + n.progressMs);
  assert.equal(sfCalls().length, 1); assert(sfCalls()[0].url.endsWith("/users/" + DEFAULT_SF + "/streams/current")); assert(!(sfCalls()[0].opts.headers || {}).Authorization, "no credentials are sent");
  assert(!r.body.includes("spotifyPopularity") && !r.body.includes("deviceName") && !r.body.includes("appleMusic") && !r.body.includes(DEFAULT_SF), "only the fields the page needs reach the browser");
});
test("stats.fm: STATSFM_USER_ID overrides the default user; an invalid value is not used (Discord takes over, stats.fm not contacted)", async () => {
  reset(); sfSet(); await recent(Object.assign({ STATSFM_USER_ID: "abc123_XYZ-9" }, REDIS)); assert(sfCalls()[0].url.includes("/users/abc123_XYZ-9/streams/current"));
  reset(); sfSet(); lan.spotify = sp(D, "Backup"); const r = await recent(Object.assign({ STATSFM_USER_ID: "bad id/../x" }, REDIS)); assert.equal(sfCalls().length, 0); assert.equal(r.json.now.title, "Backup"); assert.equal(srcOf(r), "discord");
});
const sfFixture = n => JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures", n), "utf8"));
const APT = (secs, over) => sfItem(Object.assign({ item: { progressMs: secs * 1000, date: new Date(Date.now() - secs * 1000).toISOString() }, track: { name: "APT.", durationMs: 169917, artists: [{ id: 1, name: "ROSÉ" }, { id: 2, name: "Bruno Mars" }], albums: [{ id: 3, name: "APT.", image: "https://is1-ssl.mzstatic.com/image/thumb/x/768x768bb.jpg" }], externalIds: { spotify: ["5vNRhkKd0yEAg8suGBpjeY"] } } }, over || {}));
test("REGRESSION (production): stats.fm says isPlaying:true for APT. (ROSÉ, Bruno Mars) -> /api/recent must return it as `now` at EVERY point of the song, not only in the first half", async () => {
  for (const secs of [0, 5, 30, 60, 85, 95, 100, 140, 165]) {
    reset(); lan.sf = APT(secs); lan.status = 0; const r = await recent(); const n = r.json.now;
    assert(n, "now must not be null at " + secs + " s into the song"); assert.equal(n.title, "APT."); assert.equal(n.artists, "ROSÉ, Bruno Mars"); assert.equal(n.album, "APT."); assert.equal(n.id, "5vNRhkKd0yEAg8suGBpjeY"); assert(n.cover.startsWith("https://is1-ssl.mzstatic.com/")); assert.equal(srcOf(r), "statsfm");
    assert(Math.abs(n.progressMs - secs * 1000) < 2500, "progress is the live progressMs (" + n.progressMs + " vs " + secs * 1000 + "), not progress + elapsed-since-date"); assert.equal(r.json.live, true); assert.equal(r.json.items[0].title, "APT.", "and it is recorded in the history");
  }
});
test("stats.fm: `date` is never added to progressMs (progress is capped at the duration only); a missing or invalid date changes nothing", async () => {
  reset(); sfSet({ item: { progressMs: 10000, date: new Date(Date.now() - 30000).toISOString() } }); let r = await recent(); assert.equal(r.json.now.progressMs, 10000);
  reset(); sfSet({ item: { progressMs: 219000, date: new Date().toISOString() } }); r = await recent(); assert.equal(r.json.now.progressMs, 219000); reset(); sfSet({ item: { progressMs: 999999, date: new Date().toISOString() } }); r = await recent(); assert.equal(r.json.now.progressMs, 219724, "capped at the duration");
  reset(); sfSet({ item: { progressMs: 5000, date: "not a date" } }); r = await recent(); assert.equal(r.json.now.progressMs, 5000); reset(); lan.sf = sfItem({ item: { progressMs: 7000 } }); delete lan.sf.item.date; r = await recent(); assert.equal(r.json.now.progressMs, 7000);
});
test("stats.fm: an item that claims to be playing but whose state is older than the whole track (+90 s) is stale and NOT playing; just inside the limit it is playing", async () => {
  reset(); sfSet({ track: { durationMs: 200000 }, item: { progressMs: 200000, date: new Date(Date.now() - 300000).toISOString() } }); let r = await recent(); assert.equal(r.json.now, null); assert.deepEqual(r.json.items, []);
  reset(); sfSet({ track: { durationMs: 200000 }, item: { progressMs: 190000, date: new Date(Date.now() - 280000).toISOString() } }); r = await recent(); assert.equal(r.json.now.title, "vampire");
});
test("REAL recorded stats.fm payloads: paused APT. (isPlaying:false, recorded 2026-12-11) is not playing; the recorded playing payload (vampire, recorded 2026-12-09, date refreshed) parses with the real field layout", async () => {
  reset(); lan.sf = sfFixture("statsfm-current-paused.json"); lan.status = 0; let r = await recent(); assert.equal(r.json.now, null, "paused is never shown as playing"); assert.deepEqual(r.json.items, []); assert.equal(r.json.live, true);
  reset(); const pl = sfFixture("statsfm-current-playing.json"); assert.equal(pl.item.isPlaying, true); pl.item.date = new Date(Date.now() - 20000).toISOString(); lan.sf = pl; r = await recent();
  assert.equal(r.json.now.title, "vampire"); assert.equal(r.json.now.artists, "Olivia Rodrigo"); assert.equal(r.json.now.album, "GUTS"); assert.equal(r.json.now.id, "1kuGVB7EU95pJObxwvfwKS"); assert(r.json.now.cover.includes("mzstatic.com")); assert.equal(r.json.now.progressMs, 165260); assert.equal(r.json.now.durationMs, 219724);
  const paused = sfFixture("statsfm-current-paused.json"); paused.item.isPlaying = true; paused.item.date = new Date(Date.now() - 5000).toISOString(); reset(); lan.sf = paused; lan.status = 0; r = await recent(); assert.equal(r.json.now.title, "APT."); assert.equal(r.json.now.artists, "ROSÉ"); assert.equal(r.json.now.progressMs, 148571);
});
test("stats.fm: nothing playing (isPlaying:false, item null, empty object, 404) is never shown as playing and records nothing; Discord is used instead", async () => {
  for (const [name, v] of [["paused", sfItem({ item: { isPlaying: false } })], ["item null", { item: null }], ["empty", {}], ["404", 404]]) {
    reset(); lan.sf = v; let r = await recent(); assert.equal(r.status, 200, name); assert.equal(r.json.now, null, name); assert.deepEqual(r.json.items, [], name); assert.equal(r.json.live, true, name);
    lan.spotify = sp(D, "Discord Song"); r = await recent(); assert.equal(r.json.now.title, "Discord Song", name); assert.equal(srcOf(r), "discord", name); assert.equal(r.json.items.length, 1, name);
  }
});
test("stats.fm: robust to missing/odd fields (no album, no artists, no Spotify id, non-HTTPS cover, bad duration)", async () => {
  reset(); sfSet({ track: { albums: [], artists: [], externalIds: {}, durationMs: -5 } }); let r = await recent(); const i = r.json.items[0];
  assert.equal(i.title, "vampire"); assert.equal(i.artists, ""); assert.equal(i.album, ""); assert.equal(i.cover, ""); assert.equal(i.id, ""); assert.equal(i.url, ""); assert.equal(r.json.now.progressMs, 0, "no duration -> no progress");
  reset(); sfSet({ track: { albums: [{ name: "A", image: "http://insecure/x.jpg" }], artists: [{ name: "X" }, { name: "Y" }, null, { id: 3 }], externalIds: { spotify: ["short", SPID] } } }); r = await recent(); assert.equal(r.json.items[0].cover, ""); assert.equal(r.json.items[0].artists, "X, Y"); assert.equal(r.json.items[0].id, SPID, "first valid Spotify id");
  reset(); sfSet({ track: { name: "   " } }); r = await recent(); assert.equal(r.json.now, null, "no title -> not a song");
});
test("priority: stats.fm is queried first and WINS - Discord playing something else never overwrites it (now, history, source)", async () => {
  reset(); sfSet({ track: { name: "FromStatsfm", artists: [{ name: "S Artist" }], externalIds: { spotify: ["S".repeat(22)] } } }); lan.spotify = sp(D, "FromDiscord");
  let r = await recent(); assert.equal(r.json.now.title, "FromStatsfm"); assert.equal(srcOf(r), "statsfm"); assert.deepEqual(r.json.items.map(i => i.title), ["FromStatsfm"], "the Discord song is not recorded");
  const urls = calls.map(c => c.url).filter(u => u.includes("stats.fm") || u.includes("lanyard")); assert(urls[0].includes("stats.fm"), "stats.fm is asked first: " + urls[0]);
  r = await recent(); assert.equal(r.json.now.title, "FromStatsfm", "a second request does not flip to Discord"); assert.equal(raw().length, 1, "only one stored play");
});
test("fallback: every stats.fm failure mode (network, HTTP 5xx/429, garbage body) falls back to Discord without breaking /api/recent", async () => {
  for (const [name, v] of [["network", "down"], ["500", 500], ["429", 429], ["garbage", "garbage"], ["array", []], ["string", "x"]]) {
    reset(); lan.sf = v; lan.spotify = sp(D, "Backup Song"); const r = await recent();
    assert.equal(r.status, 200, name); assert.equal(r.json.now.title, "Backup Song", name); assert.equal(srcOf(r), "discord", name); assert.equal(r.json.items[0].id, D, name); assert.equal(r.json.ok, true, name); assert.equal(r.json.live, true, name);
  }
});
test("fallback: Discord failing (network, 404 not monitored, 5xx) does not affect stats.fm", async () => {
  for (const st of [0, 404, 503]) { reset(); lan.status = st; sfSet({ track: { name: "Only Statsfm" } }); const r = await recent(); assert.equal(r.status, 200, "status " + st); assert.equal(r.json.now.title, "Only Statsfm"); assert.equal(srcOf(r), "statsfm"); assert.equal(r.json.live, true); assert.equal(r.json.items.length, 1); }
});
test("isolation: both providers down -> 200, no current song, history kept, live:false; one recovering brings it back", async () => {
  reset(); await play(D, "Kept"); lan.spotify = null; lan.status = 0; lan.sf = "down"; let r = await recent();
  assert.equal(r.status, 200); assert.equal(r.json.now, null); assert.equal(r.json.live, false); assert.deepEqual(r.json.items.map(i => i.title), ["Kept"]); assert.equal(r.json.ok, true);
  sfSet({ track: { name: "Back", externalIds: { spotify: ["B".repeat(22)] } } }); r = await recent(); assert.equal(r.json.now.title, "Back"); assert.deepEqual(r.json.items.map(i => i.title), ["Back", "Kept"]);
});
test("isolation: a Redis failure never hides the stats.fm song", async () => {
  reset(); sfSet({ track: { name: "Redis Down" } }); db.fail = true; const r = await recent(); assert.equal(r.status, 200); assert.equal(r.json.ok, false); assert.equal(r.json.now.title, "Redis Down"); assert.equal(srcOf(r), "statsfm"); assert.deepEqual(r.json.items, []);
});
test("same song on both providers: stats.fm keeps the title and progress; Discord only fills what is missing (Spotify id/link, cover) - ONE history entry", async () => {
  reset(); sfSet({ item: { platform: "APPLE_MUSIC" }, track: { name: "Landline", artists: [{ name: "Binki" }], albums: [{ name: "Alb", image: "" }], externalIds: { appleMusic: ["1"] } } }); lan.spotify = sp(D, "landline", { artist: "Binki", album: "Alb" });
  const r = await recent(); assert.equal(r.json.now.title, "Landline", "stats.fm's spelling is kept"); assert.equal(r.json.now.id, D); assert(r.json.now.url.endsWith(D)); assert(r.json.now.cover.includes(D)); assert.equal(srcOf(r), "statsfm");
  assert(r.json.now.progressMs >= 60000 && r.json.now.progressMs < 63000, "stats.fm progress is kept"); assert.equal(r.json.items.length, 1); assert.equal(r.json.items[0].id, D); assert.equal(raw()[0].startMs, 0, "no Discord timestamps copied over stats.fm's progress");
});
test("recent: dedup - the same play reported by stats.fm WITHOUT a Spotify id and by Discord (with id) is ONE entry, and it gets the id/link; stats.fm again keeps it one", async () => {
  reset(); const A = "A".repeat(22); lan.status = 0; sfSet({ item: { platform: "APPLE_MUSIC" }, track: { name: "Landline", artists: [{ name: "Binki" }], externalIds: { appleMusic: ["1"] } } }); let r = await recent(); assert.equal(r.json.items.length, 1); assert.equal(r.json.items[0].id, "");
  lan.status = 200; lan.sf = null; r = await play(A, "landline", { artist: "Binki" }); assert.equal(r.json.items.length, 1, "Discord after stats.fm: same song"); assert.equal(r.json.items[0].id, A); assert(r.json.items[0].url.endsWith(A));
  lan.spotify = null; lan.status = 0; sfSet({ item: { platform: "APPLE_MUSIC" }, track: { name: "Landline", artists: [{ name: "Binki" }], externalIds: { appleMusic: ["1"] } } }); r = await recent(); assert.equal(r.json.items.length, 1, "stats.fm after Discord: same song");
});
test("history: stats.fm songs A, B then Discord-only A -> three plays stored, public list unique (A, B), newest first; the same stats.fm song again adds nothing", async () => {
  reset(); const A = "A".repeat(22), B = "B".repeat(22), mk = (n, id) => sfSet({ track: { name: n, artists: [{ name: "X" }], externalIds: { spotify: [id] } } });
  mk("A", A); await recent(); await recent(); mk("B", B); await recent(); lan.sf = null; lan.spotify = sp(A, "A", { artist: "X" }); const r = await recent();
  assert.deepEqual(raw().map(i => i.title), ["A", "B", "A"]); assert.deepEqual(r.json.items.map(i => i.title), ["A", "B"]); assert.equal(r.json.items[0].id, A);
});
test("recent: cleanup - duplicates stored by older versions are merged; real back-to-back repeats are kept as plays but shown once", async () => {
  reset(); const A = "A".repeat(22), B = "B".repeat(22), e = (id, s, en) => ({ id, title: "Song " + id[0], artists: "x", album: "", cover: "", url: "", playedAt: new Date().toISOString(), startMs: s, endMs: en, durationMs: en - s });
  db.data.set("whoismatheo:recent-plays", JSON.stringify([e(A, 5_000_000, 5_200_000), e(A, 3_000_000, 3_200_000), e(A, 1_000_000, 1_200_000), e(B, 500, 900)]));
  let r = await recent(); assert.deepEqual(ids(r), [A, B], "scattered entries of one song collapse into one");
  const two = [e(A, 1_200_000, 1_400_000), e(A, 1_000_000, 1_200_000)];
  assert.equal(HIST.collapse(two).length, 2, "a repeat that began exactly when the previous play ended is real");
  db.data.set("whoismatheo:recent-plays", JSON.stringify(two)); r = await recent(); assert.deepEqual(ids(r), [A], "public list shows it once");
});
test("minecraft: real profile for sxhq (uuid, skin model, equipped + owned pan/common capes as data uris, fixed favorite server)", async () => {
  const prev = global.fetch, png = Buffer.from("89504e470d0a1a0a", "hex"), id = "0123456789abcdef0123456789abcdef";
  const PAN = "28de4a81688ad18b49e735a273e086c18f1e3966956123ccb574034c06f5d336", COMMON = "5ec930cdd2629c8771655c60eebeb867b4b6559b0e6d3bc71c40c96347fa03f0", BUILDER = "2c579968c64c1719740fd8c2a451461879b238002574fce48f7d1a7c36a1c7d4", AURORA = "7c418dfbd37412a55e9f1425c9807a591ad10cf71b1edb576a587be9114c277f";
  const mk = cape => Buffer.from(JSON.stringify({ textures: { SKIN: { url: "http://textures.minecraft.net/texture/skin1", metadata: { model: "slim" } }, ...(cape ? { CAPE: { url: "http://textures.minecraft.net/texture/" + cape } } : {}) } })).toString("base64");
  const seen = []; let down = false, tex = mk("cape1"), missing = null;
  global.fetch = async url => { seen.push(url); if (down) return { ok: false, status: 503, json: async () => ({}) };
    if (url.includes("lookup/name/sxhq")) return { ok: true, json: async () => ({ id, name: "sxhq" }) };
    if (url.includes("sessionserver")) return { ok: true, json: async () => ({ name: "sxhq", properties: [{ name: "textures", value: tex }] }) };
    if (url.startsWith("https://textures.minecraft.net/")) return missing && url.endsWith(missing) ? { ok: false, status: 404 } : { ok: true, arrayBuffer: async () => png };
    return { ok: false, status: 404, json: async () => ({}) }; };
  try {
    let r = await call(load("minecraft.js", {})); const j = JSON.parse(r.body);
    assert.equal(r.status, 200); assert.equal(j.name, "sxhq"); assert.equal(j.uuid, "01234567-89ab-cdef-0123-456789abcdef"); assert.equal(j.edition, "java");
    assert.equal(j.skin.model, "slim"); assert(j.skin.data.startsWith("data:image/png;base64,"));
    assert.deepEqual(j.capes.map(c => c.id), ["cape1", PAN, COMMON, BUILDER, AURORA]); assert.deepEqual(j.capes.map(c => c.active), [true, false, false, false, false]); assert(j.capes.every(c => c.data.startsWith("data:image/png;base64,")));
    assert.deepEqual([j.server.name, j.server.address, j.server.icon, j.server.source], ["Miami Practice", "miamiprac.com", "https://api.mcsrvstat.us/icon/miamiprac.com", "favorite"]);
    assert(/s-maxage=60,/.test(r.headers["cache-control"]));
    assert(seen.every(u => /^https:\/\/(api\.minecraftservices\.com|sessionserver\.mojang\.com|textures\.minecraft\.net)\//.test(u)));
    tex = mk(PAN); missing = COMMON;
    r = await call(load("minecraft.js", {})); const k = JSON.parse(r.body);
    assert.deepEqual(k.capes.map(c => c.id), [PAN, BUILDER, AURORA]); assert.equal(k.capes[0].active, true, "equipped owned cape is marked active, deduplicated, and a failing texture is dropped");
down = true; r = await call(load("minecraft.js", {})); assert.equal(r.status, 503); assert.deepEqual(JSON.parse(r.body), { error: "unavailable" });
  } finally { global.fetch = prev; }
});
test("recent: public list never has more than 10 entries; the oldest drops out; order newest -> oldest; storage is capped", async () => {
  reset(); let r; for (let n = 0; n < 14; n++) r = await play(String.fromCharCode(65 + n).repeat(22), "Song " + n);
  assert.equal(r.json.items.length, 10); assert.equal(r.json.items[0].title, "Song 13"); assert.equal(r.json.items[9].title, "Song 4");
  const t = r.json.items.map(i => +new Date(i.playedAt)); assert(t.every((v, k) => k === 0 || t[k - 1] >= v));
  assert.equal(raw().length, 14, "every distinct play is stored (the public list is what is capped at 10)");
  for (let n = 14; n < 46; n++) await play(String.fromCharCode(65 + (n % 26)).repeat(22) + "" , "Song " + n);
  assert(raw().length <= HIST.STORE_MAX, "the stored list is capped at STORE_MAX (" + HIST.STORE_MAX + ")");
});
test("recent: entries are kept while no music is detected", async () => { reset(); await play("A".repeat(22), "A"); lan.spotify = null; const r = await recent(); assert.deepEqual(ids(r), ["A".repeat(22)]); assert.equal(r.json.live, true); });
test("recent: PERSISTENCE - history survives a restart of the environment (fresh modules, same database)", async () => {
  reset(); await play("A".repeat(22), "A"); await play("B".repeat(22), "B"); lan.spotify = null;
  const r = await recent(); assert.deepEqual(ids(r), ["B".repeat(22), "A".repeat(22)]);
  assert(db.data.has("whoismatheo:recent-plays"));
  assert(!fs.existsSync(path.join(root, "api", "_lib", "history.json")));
});
test("recent: legacy KV_REST_API_* variable names work too", async () => { reset(); const r = await recent({ KV_REST_API_URL: REDIS.UPSTASH_REDIS_REST_URL, KV_REST_API_TOKEN: REDIS.UPSTASH_REDIS_REST_TOKEN }); assert.equal(r.status, 200); });
test("recent: two simultaneous requests with the same new song record it once (lock)", async () => {
  reset(); lan.spotify = sp("C".repeat(22), "C"); const h = load("recent.js", REDIS); await Promise.all([call(h), call(h), call(h)]); const r = await recent(); assert.equal(r.json.items.length, 1);
});
test("recent: incomplete Discord data - no track id -> entry without link; no timestamps; listening flag off -> nothing recorded", async () => {
  reset(); lan.spotify = { song: "Local thing", artist: "", album: "", timestamps: {} }; let r = await recent(); const i = r.json.items[0];
  assert.equal(i.title, "Local thing"); assert.equal(i.url, ""); assert.equal(i.cover, ""); assert.equal(i.artists, "");
  reset(); lan.spotify = { song: "", track_id: "x" }; r = await recent(); assert.deepEqual(r.json.items, []);
  reset(); lan.user = Object.assign({}, lan.user); lan.spotify = null; r = await recent(); assert.deepEqual(r.json.items, []);
  reset(); lan.spotify = sp("D".repeat(22), "D", { album_art_url: "javascript:alert(1)", track_id: "../../evil" }); r = await recent(); assert.equal(r.json.items[0].url, ""); assert.equal(r.json.items[0].cover, "");
});
test("recent: Lanyard down / not monitoring -> stored history still served; live=false only when stats.fm is unreachable too; no entry invented", async () => {
  reset(); await play("A".repeat(22), "A"); for (const st of [0, 404, 500]) { lan.status = st; lan.sf = "down"; let r = await recent(); assert.equal(r.status, 200); assert.equal(r.json.live, false, "no source reachable"); assert.deepEqual(ids(r), ["A".repeat(22)]); lan.sf = null; r = await recent(); assert.equal(r.json.live, true, "stats.fm answered (nothing playing): the system is live"); assert.deepEqual(ids(r), ["A".repeat(22)]); }
});
test("recent: storage network error -> 200 degraded (ok:false, empty list), no secret in the response", async () => { reset(); db.fail = true; const r = await recent(); assert.equal(r.status, 200); assert.deepEqual(r.json.items, []); assert.equal(r.json.ok, false); assert(!r.body.includes("REDIS_TOKEN")); });
test("recent: corrupt stored value is treated as empty, not as a crash", async () => { reset(); db.data.set("whoismatheo:recent-plays", "{not json"); const r = await recent(); assert.equal(r.status, 200); assert.deepEqual(r.json.items, []); });
test("recent: only GET/HEAD; headers are safe; visitors cannot write", async () => {
  reset(); for (const m of ["POST", "PUT", "DELETE", "PATCH"]) { const r = await call(load("recent.js", REDIS), { method: m }); assert.equal(r.status, 405); }
  const r = await recent(); assert.equal(r.headers["x-content-type-options"], "nosniff"); assert(/s-maxage/.test(r.headers["cache-control"]));
  assert.equal(db.data.size, 0, "rejected methods wrote nothing");
});

test("track: 404 when no secret is configured; 401 without/with a wrong secret; 200 with the right one and it records", async () => {
  reset(); lan.spotify = sp("E".repeat(22), "E"); const SECRET = "s".repeat(24);
  assert.equal((await call(load("track.js", REDIS))).status, 404);
  const h = load("track.js", Object.assign({ TRACK_SECRET: SECRET }, REDIS));
  assert.equal((await call(h)).status, 401); assert.equal((await call(h, { headers: { authorization: "Bearer wrong" } })).status, 401); assert.equal((await call(h, { headers: { authorization: SECRET } })).status, 401);
  const ok = await call(h, { headers: { authorization: "Bearer " + SECRET } }); assert.equal(ok.status, 200); assert.equal(JSON.parse(ok.body).added, true); assert.equal(ok.headers["cache-control"], "no-store");
  assert.equal((await call(h, { method: "POST", headers: { authorization: "Bearer " + SECRET } })).status, 405);
  assert.equal(JSON.parse(db.data.get("whoismatheo:recent-plays")).length, 1);
});
test("track: a short secret is ignored (cannot be configured insecurely); CRON_SECRET is accepted", async () => {
  reset(); assert.equal((await call(load("track.js", Object.assign({ TRACK_SECRET: "short" }, REDIS)), { headers: { authorization: "Bearer short" } })).status, 404);
  const C = "c".repeat(20); assert.equal((await call(load("track.js", Object.assign({ CRON_SECRET: C }, REDIS)), { headers: { authorization: "Bearer " + C } })).status, 200);
});

const prof = async (env) => { const r = await call(load("profile.js", env || {})); return Object.assign(r, { json: JSON.parse(r.body) }); };
test("profile: without a bot token -> avatar/name/badges from Lanyard, banner null (not invented), bannerSource=no_token, no bio field", async () => {
  reset(); lan.user.public_flags = (1 << 6) | (1 << 22); const r = await prof(); assert.equal(r.status, 200);
  assert.equal(r.json.banner, null); assert.equal(r.json.bannerSource, "no_token"); assert.equal(r.json.displayName, "Matheo"); assert.deepEqual(r.json.badges, ["hypesquadBravery", "activeDeveloper"]);
  assert(r.json.avatar.startsWith("https://cdn.discordapp.com/avatars/" + ID + "/")); assert.equal(r.json.accentColor, ""); assert.equal(r.json.decoration, "");
  assert.equal(r.json.bio, "", "the bio is not available from any official API: empty unless YOU stored it in Lanyard KV");
  assert(calls.every(c => !c.url.startsWith("https://discord.com")), "no Discord API call without a token");
});
test("profile: no flags -> no badges (never shows badges you do not have)", async () => { reset(); lan.user.public_flags = 0; assert.deepEqual((await prof()).json.badges, []); lan.user.public_flags = undefined; assert.deepEqual((await prof()).json.badges, []); });
test("profile: with a bot token -> OFFICIAL API gives the real banner (animated gif when the hash starts with a_), accent colour, decoration; token never leaks", async () => {
  reset(); lan.discordApi = (url, opts) => { assert.equal(opts.headers.Authorization, "Bot BOT_secret_value"); assert.equal(url, "https://discord.com/api/v10/users/" + ID);
    return J({ id: ID, username: "matheo", global_name: "Matheo", avatar: "a_" + "f".repeat(32), banner: "a_" + "9".repeat(32), accent_color: 0x2b6cb0, public_flags: 4194304, avatar_decoration_data: { asset: "a_deco123456", sku_id: "1" } }); };
  const r = await prof({ DISCORD_BOT_TOKEN: "BOT_secret_value" });
  assert.equal(r.json.bannerSource, "ok"); assert.equal(r.json.banner.animated, true); assert.equal(r.json.banner.url, `https://cdn.discordapp.com/banners/${ID}/a_${"9".repeat(32)}.gif?size=1024`); assert.equal(r.json.banner.staticUrl, `https://cdn.discordapp.com/banners/${ID}/a_${"9".repeat(32)}.png?size=1024`);
  assert.equal(r.json.accentColor, "#2b6cb0"); assert(r.json.decoration.includes("/avatar-decoration-presets/a_deco123456.png")); assert(r.json.avatar.endsWith(".gif?size=256")); assert.deepEqual(r.json.badges, ["activeDeveloper"]);
  assert(!r.body.includes("BOT_secret_value")); assert(/s-maxage=60/.test(r.headers["cache-control"]), "cached 1 min: a changed banner shows up without touching the code");
});
test("profile: static banner -> png; user without banner -> null; bad token -> bannerSource=bad_token (card falls back); bad hash rejected", async () => {
  reset(); lan.discordApi = () => J({ id: ID, username: "m", banner: "8".repeat(32), avatar: null }); let r = await prof({ DISCORD_BOT_TOKEN: "t" }); assert.equal(r.json.banner.animated, false); assert(r.json.banner.url.endsWith(".png?size=1024"));
  lan.discordApi = () => J({ id: ID, username: "m", banner: null }); r = await prof({ DISCORD_BOT_TOKEN: "t" }); assert.equal(r.json.banner, null); assert.equal(r.json.bannerSource, "ok");
  lan.discordApi = () => J({ message: "401: Unauthorized" }, 401); r = await prof({ DISCORD_BOT_TOKEN: "t" }); assert.equal(r.status, 200); assert.equal(r.json.banner, null); assert.equal(r.json.bannerSource, "bad_token");
  lan.discordApi = () => J({ id: ID, username: "m", banner: "../../x?y=" }); r = await prof({ DISCORD_BOT_TOKEN: "t" }); assert.equal(r.json.banner, null);
});
test("profile: Discord API network failure -> still 200 from Lanyard data; both sources down -> error code only", async () => {
  reset(); lan.discordApi = () => { throw new Error("boom"); }; let r = await prof({ DISCORD_BOT_TOKEN: "t" }); assert.equal(r.status, 200); assert.equal(r.json.bannerSource, "error"); assert.equal(r.json.banner, null);
  lan.status = 0; lan.discordApi = () => { throw new Error("boom"); }; r = await prof({ DISCORD_BOT_TOKEN: "t" }); assert.notEqual(r.status, 200); assert(Object.keys(r.json).join() === "error");
});

test("profile: bio only comes from the owner's own Lanyard KV key 'bio' (trimmed to 600 chars); non-string KV values are ignored", async () => {
  reset(); const orig = global.fetch; const withKv = kv => { global.fetch = async (u, o) => { if (String(u).startsWith("https://api.lanyard.rest/")) return J({ success: true, data: { discord_user: lan.user, kv } }); return orig(u, o); }; };
  withKv({ bio: "Hola\\nmundo " + "x".repeat(700) }); let r = await prof(); assert(r.json.bio.startsWith("Hola") && r.json.bio.length === 600);
  withKv({ bio: 42 }); r = await prof(); assert.equal(r.json.bio, ""); withKv({}); r = await prof(); assert.equal(r.json.bio, ""); install();
});

test("history logic: applyTrack unit cases", () => {
  const { applyTrack } = require(path.join(root, "api/_lib/history.js")), t = (id, s = 0, e = 0) => ({ id, title: id, artists: "", album: "", cover: "", url: "", startMs: s, endMs: e });
  assert.deepEqual(applyTrack([], null, "x"), { items: [], added: false }); let r = applyTrack([], t("a"), "1"); assert.equal(r.added, true);
  assert.equal(applyTrack(r.items, t("a"), "2").added, false); r = applyTrack(r.items, t("b"), "3"); assert.deepEqual(r.items.map(i => i.id), ["b", "a"]);
  let l = []; for (let n = 0; n < 45; n++) l = applyTrack(l, t("t" + n), "x").items; assert.equal(l.length, require(path.join(root, "api/_lib/history.js")).STORE_MAX);
});

test("cleanup: no Spotify Web API / OAuth code or variables remain in api/, script.js or config", () => {
  const files = []; (function walk(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); f.isDirectory() ? walk(p) : files.push(p); } })(path.join(root, "api"));
  files.push(path.join(root, "script.js"), path.join(root, ".env.example"), path.join(root, "vercel.json"));
  for (const f of files) { const c = fs.readFileSync(f, "utf8"); assert(!/api\.spotify\.com|accounts\.spotify\.com|SPOTIFY_(CLIENT|REFRESH|REDIRECT|SETUP)|refresh_token|\/api\/spotify|\/api\/now/.test(c), f + " still references the old Spotify API"); }
  for (const gone of ["api/spotify", "api/_lib/spotify.js", "api/now.js"]) assert(!fs.existsSync(path.join(root, gone)), gone + " should be removed");
});
test("security: no secrets in the repository files (frontend/config)", () => {
  for (const f of ["script.js", "index.html", ".env.example"]) { const c = fs.readFileSync(path.join(root, f), "utf8"); assert(!/(Bot |Bearer )[A-Za-z0-9._-]{20,}|[MN][A-Za-z0-9_-]{23,}\.[\w-]{6}\.[\w-]{27,}/.test(c), f + " looks like it contains a token"); }
  assert(/DISCORD_BOT_TOKEN/.test(fs.readFileSync(path.join(root, ".env.example"), "utf8")));
});

(async () => { let pass = 0;
  for (const [n, f] of tests) { try { await f(); pass++; console.log("  ok   " + n); } catch (e) { console.log("  FAIL " + n + "\n       " + (e && e.stack || e)); process.exitCode = 1; } }
  console.log("\n" + pass + "/" + tests.length + " passed (simulated Lanyard / Discord / Redis)"); process.exit(process.exitCode || 0); })();
