"use strict";
const { fetchPresence, spotifyFrom, discordId } = require("./lanyard");
const { applyTrack, collapse, sameSong } = require("./history");
const lastfm = require("./lastfm");
const store = require("./storage");

const publicNow = (t, source) => t ? { id: t.id, title: t.title, artists: t.artists, album: t.album, cover: t.cover, url: t.url, durationMs: t.durationMs || 0, source } : null;

async function fromLastfm() {
  if (!lastfm.configured()) return { ok: false, track: null };
  try { return { ok: true, track: await lastfm.nowPlaying() }; }
  catch (e) { console.error("[sync] last.fm unavailable:", e.code || e.message); return { ok: false, track: null }; }
}

async function fromDiscord() {
  try { return { ok: true, track: spotifyFrom(await fetchPresence(discordId())) }; }
  catch (e) { console.error("[sync] presence unavailable:", e.code || e.message); return { ok: false, track: null }; }
}

function enrich(primary, other) {
  if (!primary || !other || !sameSong(primary, other)) return primary;
  const t = Object.assign({}, primary);
  if (!t.id && other.id) { t.id = other.id; t.url = other.url || t.url; }
  if (!t.cover && other.cover) t.cover = other.cover;
  if (!t.album && other.album) t.album = other.album;
  if (!(t.startMs > 0) && other.startMs > 0) { t.startMs = other.startMs; t.endMs = other.endMs || 0; }
  return t;
}

async function sync() {
  let items = [], storage = "ok";
  try { items = collapse(await store.loadItems()); }
  catch (e) { storage = "unavailable"; console.error("[sync] storage unavailable:", e.code || e.message); }
  const [lf, dc] = await Promise.all([fromLastfm(), fromDiscord()]);
  let track = null, source = null;
  if (lf.track) { track = enrich(lf.track, dc.track); source = "lastfm"; }
  else if (dc.track) { track = dc.track; source = "discord"; }
  const live = lf.ok || dc.ok;
  if (track && source === "lastfm" && !(+track.durationMs > 0) && !(track.startMs > 0) && !(items[0] && sameSong(items[0], track) && +items[0].durationMs > 0)) track.durationMs = await lastfm.duration(track);
  const now = publicNow(track, source);
  if (!track) return { items, added: false, live, now: null, storage };
  if (storage !== "ok") return { items, added: false, live, now, storage };
  let locked = false;
  try { locked = await store.lock(); } catch (e) { storage = "unavailable"; console.error("[sync] lock failed:", e.code || e.message); }
  if (!locked) return { items, added: false, live, now, storage };
  try {
    const raw = await store.loadItems();
    items = collapse(raw);
    const r = applyTrack(items, track, new Date().toISOString());
    if (r.added || r.updated || items.length !== raw.length) await store.saveItems(r.items);
    return { items: r.items, added: r.added, live, now, storage };
  } catch (e) {
    console.error("[sync] storage write failed:", e.code || e.message);
    return { items, added: false, live, now, storage: "unavailable" };
  } finally { await store.unlock(); }
}

module.exports = { sync };
