"use strict";
const { timeout, fail } = require("./http");

const BASE = "https://api-v2.stats.fm/api/v1/users/";
const DEFAULT_USER = "314o3hxbydynxroslfbekhsg3gv4";
const USER_RE = /^[A-Za-z0-9_-]{3,64}$/, SPOTIFY_RE = /^[A-Za-z0-9]{22}$/;
const MAX_DURATION = 6 * 3600e3, END_SLACK = 20000;

const userId = () => { const u = String(process.env.STATSFM_USER_ID || "").trim() || DEFAULT_USER; return USER_RE.test(u) ? u : null; };

const httpsUrl = u => typeof u === "string" && /^https:\/\//.test(u) ? u : "";
const num = v => Number.isFinite(+v) && +v > 0 ? +v : 0;

async function current() {
  const id = userId(); if (!id) throw fail(503, "not_configured", "invalid STATSFM_USER_ID");
  let r;
  try { r = await fetch(BASE + id + "/streams/current", { headers: { Accept: "application/json" }, signal: timeout(8000) }); }
  catch (e) { throw fail(502, "statsfm_unreachable", String(e && e.message)); }
  if (r.status === 404) return null;
  if (!r.ok) throw fail(502, "statsfm_error", "stats.fm " + r.status);
  let j = null; try { j = await r.json(); } catch (_) {}
  if (!j || typeof j !== "object") throw fail(502, "statsfm_error", "unexpected stats.fm payload");
  const it = j.item;
  if (!it || typeof it !== "object" || it.isPlaying !== true) return null;
  const t = it.track;
  if (!t || typeof t !== "object") return null;
  const title = String(t.name || "").trim(); if (!title) return null;
  const durationMs = num(t.durationMs) <= MAX_DURATION && num(t.durationMs) >= 1000 ? Math.round(num(t.durationMs)) : 0;
  let pos = num(it.progressMs);
  const at = Date.parse(it.date);
  if (Number.isFinite(at)) pos += Math.min(Math.max(Date.now() - at, 0), MAX_DURATION);
  if (durationMs && pos > durationMs + END_SLACK) return null;
  if (durationMs) pos = Math.min(pos, durationMs);
  const artists = (Array.isArray(t.artists) ? t.artists : []).map(a => a && typeof a.name === "string" ? a.name.trim() : "").filter(Boolean).join(", ");
  const album = Array.isArray(t.albums) ? t.albums.find(a => a && typeof a === "object") : null;
  const sp = t.externalIds && Array.isArray(t.externalIds.spotify) ? t.externalIds.spotify.find(x => SPOTIFY_RE.test(String(x))) : "";
  return {
    id: sp || "", title, artists, album: album && typeof album.name === "string" ? album.name : "", cover: httpsUrl(album && album.image),
    url: sp ? "https://open.spotify.com/track/" + sp : "", startMs: 0, endMs: 0, durationMs, progressMs: durationMs ? Math.round(pos) : 0
  };
}

module.exports = { current, userId };
