const { sendJson, allowGet, sendError } = require("./_lib/http");
const { sync } = require("./_lib/sync");
const { publicItems } = require("./_lib/history");

module.exports = async (req, res) => {
  if (!allowGet(req, res)) return;
  try {
    const r = await sync();
    sendJson(res, 200, { items: publicItems(r.items), live: r.live, now: r.now || null, ok: r.storage === "ok" }, "public, max-age=0, s-maxage=2");
  } catch (e) { sendError(res, e, "api/recent", "public, max-age=0, s-maxage=2"); }
};
