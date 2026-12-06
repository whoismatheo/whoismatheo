"use strict";
const assert = require("assert"), fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const ID = "1356268956398387423";
const REDIS = { UPSTASH_REDIS_REST_URL: "https://fake-redis.upstash.io", UPSTASH_REDIS_REST_TOKEN: "REDIS_TOKEN_secret" };
const ENVKEYS = ["UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN", "KV_REST_API_URL", "KV_REST_API_TOKEN", "DISCORD_USER_ID", "DISCORD_BOT_TOKEN", "TRACK_SECRET", "CRON_SECRET"];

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
    if (url.startsWith("https://ws.audioscrobbler.com/2.0/")) {
      const q = new URL(url).searchParams; if (lan.lf === "down") throw new Error("lastfm down"); if (!lan.lf) return J({ error: 6 }, 404);
      return J(q.get("method") === "track.getinfo" ? lan.lf.info : lan.lf.recent);
    }
    if (url.startsWith("https://discord.com/api/v10/users/")) return lan.discordApi ? lan.discordApi(url, opts) : J({}, 401);
    throw new Error("unexpected fetch " + url);
  };
}
const reset = () => { db.data.clear(); db.fail = false; lan.spotify = null; lan.lf = null; lan.status = 200; lan.discordApi = null; lan.user = { id: ID, username: "matheo", global_name: "Matheo", avatar: "a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4", public_flags: 0 }; install(); };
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
const LF = Object.assign({ LASTFM_API_KEY: "a".repeat(32), LASTFM_USER: "matheo_fm" }, REDIS);
const lfTrack = (o) => Object.assign({ name: "Pilé", artist: { name: "Mauvais djo", mbid: "" }, album: { "#text": "L'Undertaker" }, url: "https://www.last.fm/music/x", image: [{ size: "small", "#text": "https://lastfm.freetls.fastly.net/i/u/34s/abc.jpg" }, { size: "extralarge", "#text": "https://lastfm.freetls.fastly.net/i/u/300x300/abc.jpg" }], "@attr": { nowplaying: "true" } }, o);
const lfSet = (track, dur) => { lan.lf = { recent: { recenttracks: { track: [track] } }, info: { track: { duration: String(dur === undefined ? 156000 : dur) } } }; };
const lfCalls = () => calls.filter(c => c.url.startsWith("https://ws.audioscrobbler.com/"));
test("last.fm: not configured -> never contacted (default behaviour is unchanged)", async () => { reset(); lfSet(lfTrack()); const r = await recent(); assert.equal(r.json.items.length, 0); assert.equal(lfCalls().length, 0); assert.equal(r.json.now, null); });
test("last.fm: Discord reports no Spotify -> the song playing on Last.fm is recorded (cover, album, duration, Spotify search link) and returned as `now`", async () => {
  reset(); lfSet(lfTrack()); const r = await recent(LF); assert.equal(r.json.items.length, 1); const i = r.json.items[0];
  assert.equal(i.title, "Pilé"); assert.equal(i.artists, "Mauvais djo"); assert.equal(i.album, "L'Undertaker"); assert.equal(i.cover, "https://lastfm.freetls.fastly.net/i/u/300x300/abc.jpg"); assert.equal(i.durationMs, 156000);
  assert(i.url.startsWith("https://open.spotify.com/search/") && i.url.includes(encodeURIComponent("Pilé"))); assert.equal(r.json.now.title, "Pilé"); assert.equal(r.json.now.durationMs, 156000);
  assert(!r.body.includes("a".repeat(32)) && !r.body.includes("matheo_fm"), "the key and the Last.fm user are never sent to the browser");
  const q = new URL(lfCalls()[0].url).searchParams; assert.equal(q.get("method"), "user.getrecenttracks"); assert.equal(q.get("user"), "matheo_fm");
});
test("last.fm: same song on the next request is not duplicated and the duration is not asked again", async () => {
  reset(); lfSet(lfTrack()); await recent(LF); const n = lfCalls().length; const r = await recent(LF); assert.equal(r.json.items.length, 1); assert.equal(lfCalls().length, n + 1, "only the recent-tracks call, no track.getinfo");
  lfSet(lfTrack({ name: "Other" })); const r2 = await recent(LF); assert.deepEqual(r2.json.items.map(i => i.title), ["Other", "Pilé"]);
});
test("last.fm: not 'now playing' (just a past scrobble), error, bad payload or invalid settings -> nothing recorded, history kept, no crash", async () => {
  reset(); lfSet(lfTrack({ "@attr": undefined, date: { uts: "1" } })); let r = await recent(LF); assert.equal(r.status, 200); assert.equal(r.json.items.length, 0); assert.equal(r.json.now, null);
  lan.lf = "down"; r = await recent(LF); assert.equal(r.status, 200); assert.equal(r.json.items.length, 0);
  lan.lf = null; r = await recent(LF); assert.equal(r.status, 200);
  lfSet(lfTrack()); r = await recent(Object.assign({}, LF, { LASTFM_API_KEY: "short" })); assert.equal(r.json.items.length, 0, "invalid key -> not used"); r = await recent(Object.assign({}, LF, { LASTFM_USER: "bad user!" })); assert.equal(r.json.items.length, 0, "invalid user -> not used");
});
test("last.fm: grey placeholder cover is ignored; Lanyard down -> Last.fm still works and the endpoint stays live", async () => {
  reset(); lfSet(lfTrack({ image: [{ size: "extralarge", "#text": "https://lastfm.freetls.fastly.net/i/u/300x300/2a96cbd8b46e442fc41c2b86b821562f.png" }] })); let r = await recent(LF); assert.equal(r.json.items[0].cover, "", "placeholder is not a cover");
  reset(); lan.status = 0; lfSet(lfTrack()); r = await recent(LF); assert.equal(r.status, 200); assert.equal(r.json.items.length, 1); assert.equal(r.json.live, true); assert.equal(r.json.now.source, "lastfm");
});
const D = "D".repeat(22), srcOf = r => r.json.now && r.json.now.source;
test("priority: Last.fm is queried first and WINS - Discord playing something else never overwrites it (now, history, source)", async () => {
  reset(); lfSet(lfTrack({ name: "FromLastfm", artist: { name: "Lf Artist", mbid: "" } })); lan.spotify = sp(D, "FromDiscord");
  let r = await recent(LF); assert.equal(r.json.now.title, "FromLastfm"); assert.equal(srcOf(r), "lastfm"); assert.deepEqual(r.json.items.map(i => i.title), ["FromLastfm"], "the Discord song is not recorded");
  const urls = calls.map(c => c.url).filter(u => u.includes("audioscrobbler") || u.includes("lanyard")); assert(urls[0].includes("audioscrobbler"), "Last.fm is asked first: " + urls[0]);
  r = await recent(LF); assert.equal(r.json.now.title, "FromLastfm", "a second request does not flip to Discord"); assert.deepEqual(r.json.items.map(i => i.title), ["FromLastfm"]);
  assert.equal(raw().length, 1, "only one stored play"); assert(!r.body.includes("a".repeat(32)));
});
test("priority: Last.fm answers but nothing is 'now playing' (a past scrobble) -> Discord is used; the past scrobble is NEVER treated as playing", async () => {
  reset(); lfSet(lfTrack({ name: "Old Scrobble", "@attr": undefined, date: { uts: "1700000000" } }));
  let r = await recent(LF); assert.equal(r.json.now, null); assert.deepEqual(r.json.items, [], "nothing recorded from a past scrobble"); assert.equal(r.json.live, true);
  lan.spotify = sp(D, "Discord Song"); r = await recent(LF); assert.equal(r.json.now.title, "Discord Song"); assert.equal(srcOf(r), "discord"); assert.deepEqual(r.json.items.map(i => i.title), ["Discord Song"]);
  lan.spotify = null; r = await recent(LF); assert.equal(r.json.now, null, "nothing playing anywhere -> no current song, history intact"); assert.equal(r.json.items.length, 1);
});
test("fallback: every Last.fm failure mode (network, HTTP error, error payload, invalid key/user, empty body) falls back to Discord without breaking /api/recent", async () => {
  const modes = [["network", () => { lan.lf = "down"; }, LF], ["error payload", () => { lan.lf = null; }, LF], ["empty recenttracks", () => { lan.lf = { recent: { recenttracks: {} }, info: {} }; }, LF], ["garbage", () => { lan.lf = { recent: "nope", info: {} }; }, LF], ["invalid key", () => lfSet(lfTrack()), Object.assign({}, LF, { LASTFM_API_KEY: "short" })], ["invalid user", () => lfSet(lfTrack()), Object.assign({}, LF, { LASTFM_USER: "bad user!" })]];
  for (const [name, setup, env] of modes) {
    reset(); setup(); lan.spotify = sp(D, "Backup Song"); const r = await recent(env);
    assert.equal(r.status, 200, name); assert.equal(r.json.now.title, "Backup Song", name); assert.equal(srcOf(r), "discord", name); assert.equal(r.json.items[0].id, D, name); assert.equal(r.json.ok, true, name); assert(!r.body.includes("a".repeat(32)) && !r.body.includes("matheo_fm"), name);
  }
});
test("fallback: Discord failing (network, 404 not monitored, 5xx) does not affect Last.fm", async () => {
  for (const st of [0, 404, 503]) { reset(); lan.status = st; lfSet(lfTrack({ name: "Only Lastfm" })); const r = await recent(LF); assert.equal(r.status, 200, "status " + st); assert.equal(r.json.now.title, "Only Lastfm"); assert.equal(srcOf(r), "lastfm"); assert.equal(r.json.live, true); assert.equal(r.json.items.length, 1); }
});
test("isolation: both providers down -> 200, no current song, history kept, live:false; one recovering brings it back", async () => {
  reset(); await play(D, "Kept"); lan.spotify = null; lan.status = 0; lan.lf = "down"; let r = await recent(LF);
  assert.equal(r.status, 200); assert.equal(r.json.now, null); assert.equal(r.json.live, false); assert.deepEqual(r.json.items.map(i => i.title), ["Kept"]); assert.equal(r.json.ok, true);
  lfSet(lfTrack({ name: "Back" })); r = await recent(LF); assert.equal(r.json.now.title, "Back"); assert.deepEqual(r.json.items.map(i => i.title), ["Back", "Kept"]);
});
test("isolation: a Last.fm duration (track.getinfo) failure or a Redis failure never hides the Last.fm song", async () => {
  reset(); lan.lf = { recent: { recenttracks: { track: [lfTrack({ name: "No Info" })] } }, info: { error: 6 } }; let r = await recent(LF); assert.equal(r.json.now.title, "No Info"); assert.equal(r.json.now.durationMs, 0); assert.equal(r.json.items.length, 1);
  reset(); lfSet(lfTrack({ name: "Redis Down" })); db.fail = true; r = await recent(LF); assert.equal(r.status, 200); assert.equal(r.json.ok, false); assert.equal(r.json.now.title, "Redis Down"); assert.equal(srcOf(r), "lastfm"); assert.deepEqual(r.json.items, []);
});
test("same song on both providers: Last.fm stays the source of the title; the Spotify id, link, cover and progress from Discord enrich it - ONE history entry", async () => {
  reset(); lfSet(lfTrack({ name: "Landline", artist: { name: "Binki", mbid: "" }, image: [] })); lan.spotify = sp(D, "landline", { artist: "Binki", album: "Alb" });
  const r = await recent(LF); assert.equal(r.json.now.title, "Landline", "Last.fm's spelling is kept"); assert.equal(r.json.now.id, D); assert(r.json.now.url.endsWith(D)); assert(r.json.now.cover.includes(D)); assert.equal(srcOf(r), "lastfm");
  assert.equal(r.json.items.length, 1); assert.equal(r.json.items[0].id, D); assert.equal(raw()[0].startMs, 1_000_000, "real progress timestamps kept for the live bar");
  const g = calls.filter(c => c.url.includes("track.getinfo")).length; assert.equal(g, 0, "no extra duration request when Discord already gives the length");
});
test("history: Last.fm songs A, B then Discord-only A -> three plays stored, public list unique (A, B), newest first; replaying the same Last.fm song does not add entries", async () => {
  reset(); lfSet(lfTrack({ name: "A", artist: { name: "X", mbid: "" } })); await recent(LF); await recent(LF); lfSet(lfTrack({ name: "B", artist: { name: "X", mbid: "" } })); await recent(LF);
  lan.lf = null; lan.spotify = sp(D, "A", { artist: "X" }); const r = await recent(LF);
  assert.deepEqual(raw().map(i => i.title), ["A", "B", "A"]); assert.deepEqual(r.json.items.map(i => i.title), ["A", "B"]); assert.equal(r.json.items[0].id, D);
});
test("recent: durationMs - missing/invalid timestamps and entries saved before this field existed give 0 (unknown), never a made-up value", async () => {
  reset(); const A = "A".repeat(22); let r = await play(A, "A", { timestamps: { start: 1_000_000 } }); assert.equal(r.json.items[0].durationMs, 0);
  db.data.set("whoismatheo:recent-plays", JSON.stringify([{ id: "B".repeat(22), title: "Old", artists: "x", album: "", cover: "", url: "", playedAt: new Date().toISOString(), startMs: 1, endMs: 2 }]));
  lan.spotify = null; r = await recent(); assert.equal(r.json.items[0].title, "Old"); assert.equal(r.json.items[0].durationMs, 0);
});
test("recent: dedup - the same song still playing across many calls is recorded once", async () => { reset(); for (let n = 0; n < 5; n++) await play("A".repeat(22), "Song A"); const r = await recent(); assert.deepEqual(ids(r), ["A".repeat(22)]); });
test("recent: A, B, A -> three plays are stored, but the public list shows each song ONCE, newest first", async () => {
  reset(); const A = "A".repeat(22), B = "B".repeat(22); await play(A, "A"); await play(B, "B"); const r = await play(A, "A");
  assert.deepEqual(raw().map(i => i.id), [A, B, A], "all plays are recorded");
  assert.deepEqual(ids(r), [A, B], "public list: no repeated song, most recent play wins the position");
});
test("recent: public list never repeats a song - by Spotify id; without id by normalised title + first artist; different ids stay different versions", async () => {
  reset(); const e = (id, title, artists, n) => ({ id, title, artists, album: "", cover: "", url: "", playedAt: new Date(2026, 0, 1, 0, n).toISOString(), startMs: 0, endMs: 0, durationMs: 0 });
  const A = "A".repeat(22), B = "B".repeat(22), C = "C".repeat(22);
  const list = [e(A, "Song", "X", 9), e("", "Héllo  World!", "Adele, Someone", 8), e(B, "Song", "X", 7), e(A, "Song", "X", 6), e("", "hello world", "adele", 5), e(C, "Song (Live)", "X", 4), e(B, "Song", "X", 3)];
  db.data.set("whoismatheo:recent-plays", JSON.stringify(list));
  const r = await recent(); const keys = r.json.items.map(i => i.id || i.title);
  assert.deepEqual(keys, [A, "Héllo  World!", B, C], "A once, Hello World once (accents/case/punctuation ignored), B once, the Live version (other id) stays");
  assert.equal(new Set(r.json.items.map(i => i.id + "|" + i.title)).size, r.json.items.length);
  assert.deepEqual(HIST.dedupe(list, { id: A, title: "Song", artists: "X" }).map(i => i.id || i.title), ["Héllo  World!", B, C], "the song playing right now is excluded");
});
test("recent: the unique list still reaches 10 songs when the stored plays contain many repeats", async () => {
  reset(); const mk = n => String.fromCharCode(97 + n).repeat(22); let r;
  for (let k = 0; k < 14; k++) { await play(mk(k % 12), "Song " + (k % 12)); }
  r = await recent(); assert.equal(r.json.items.length, 10); assert.equal(new Set(ids(r)).size, 10);
});
test("recent: same song restarted after it ended (new play) is a new stored play; pause/resume of the same play is not", async () => {
  reset(); const A = "A".repeat(22); await play(A, "A", { timestamps: { start: 1_000_000, end: 1_200_000 } });
  let r = await play(A, "A", { timestamps: { start: 1_050_000, end: 1_250_000 } }); assert.equal(raw().length, 1, "resume after a pause shifts the timestamps but is the same play");
  r = await play(A, "A", { timestamps: { start: 1_260_000, end: 1_460_000 } }); assert.equal(raw().length, 2, "started again after the previous play ended"); assert.equal(r.json.items.length, 1, "...but the public list still shows the song once");
});
test("recent: dedup - a LONG pause then resume (Discord shifts the timestamps far past the old end) is still the same play, and a real repeat right after it is still recorded", async () => {
  reset(); const A = "A".repeat(22); await play(A, "A", { timestamps: { start: 1_000_000, end: 1_200_000 } });
  let r = await play(A, "A", { timestamps: { start: 1_400_000, end: 1_600_000 } }); assert.equal(raw().length, 1, "resumed 3+ min later: same play");
  r = await play(A, "A", { timestamps: { start: 1_400_000, end: 1_600_000 } }); r = await play(A, "A", { timestamps: { start: 1_300_000, end: 1_500_000 } }); assert.equal(raw().length, 1, "seeking: same play");
  r = await play(A, "A", { timestamps: { start: 1_501_000, end: 1_701_000 } }); assert.equal(raw().length, 2, "started again when the previous play ended (after the seek): a real repeat"); assert.equal(r.json.items.length, 1);
});
test("recent: dedup - the same play reported by Last.fm (no id) and by Discord (with id) is ONE entry, and it gets the Spotify id/link", async () => {
  reset(); const A = "A".repeat(22); lan.status = 0; lfSet(lfTrack({ name: "Landline", artist: { name: "Binki", mbid: "" } })); let r = await recent(LF); assert.equal(r.json.items.length, 1); assert.equal(r.json.items[0].id, "");
  lan.status = 200; r = await play(A, "landline", { artist: "Binki" }); assert.equal(r.json.items.length, 1, "Discord after Last.fm: same song"); assert.equal(r.json.items[0].id, A); assert(r.json.items[0].url.endsWith(A));
  lan.spotify = null; lan.status = 0; r = await recent(LF); assert.equal(r.json.items.length, 1, "Last.fm after Discord: same song");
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
test("recent: Lanyard down / not monitoring -> stored history still served, live=false; no entry invented", async () => {
  reset(); await play("A".repeat(22), "A"); for (const st of [0, 404, 500]) { lan.status = st; const r = await recent(); assert.equal(r.status, 200); assert.equal(r.json.live, false); assert.deepEqual(ids(r), ["A".repeat(22)]); }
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
