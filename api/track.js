// POST /api/track  — recebe eventos da LP e grava no Turso. Público. Responde 204.
import {
  db, dbReady, ensureSchema, incC, incD,
  readBody, geoFromReq, clientIp, parseUA, classifySource,
  clean, dayKey, hourKey, hourOfDay, weekdayIdx,
  SECTIONS, SESS_STALE_MS,
} from "./_lib.js";

const LITE = process.env.TRACK_LITE === "1";
const EVENTS = new Set(["view", "ping", "sec", "scroll", "cta", "faq", "leave"]);

export default async function handler(req, res) {
  // sempre 204, aconteça o que acontecer (é telemetria, não pode travar nada)
  const done = (code = 204) => { res.statusCode = code; res.end(); };
  try {
    if (req.method !== "POST") return done(405);
    if (!dbReady) return done(204);

    const b = readBody(req);
    const ev = clean(b.ev, 12);
    const sid = clean(b.sid, 40);
    const vid = clean(b.vid, 40) || sid;
    if (!EVENTS.has(ev) || !sid) return done(204);

    const ua = String(req.headers["user-agent"] || "");
    const { device, os, browser, bot } = parseUA(ua);

    await ensureSchema();

    if (bot) { await db.execute(incC("bots")).catch(() => {}); return done(204); }

    // rate-limit leve por IP: no máx. 300 req / 60s
    const now = Date.now();
    const ip = clientIp(req);
    try {
      const rlr = await db.execute({
        sql: `INSERT INTO rl (ip, n, exp) VALUES (?, 1, ?)
              ON CONFLICT(ip) DO UPDATE SET
                n = CASE WHEN exp < ? THEN 1 ELSE n + 1 END,
                exp = CASE WHEN exp < ? THEN ? ELSE exp END
              RETURNING n`,
        args: [ip, now + 60000, now, now, now + 60000],
      });
      if (Number(rlr.rows[0]?.n || 1) > 300) return done(204);
    } catch {}

    const geo = geoFromReq(req);
    const country = geo.country || "??";
    const city = geo.city || "";
    const region = geo.region ? `${country}-${geo.region}` : "";
    const cityMember = geo.city ? `${geo.city}|${country}` : "";
    const lang = clean(b.lang, 12).toLowerCase();
    const s6 = sid.slice(0, 6);

    // feed ao vivo (tudo menos "ping"); a origem sai da própria sessão
    const feedStmt = (x) => ({
      sql: `INSERT INTO feed (t, ev, s, c, ct, d, br, src, x)
            VALUES (?, ?, ?, ?, ?, ?, ?, COALESCE((SELECT source FROM sessions WHERE sid = ?), 'direto'), ?)`,
      args: [now, ev, s6, country, city, device, browser, sid, String(x ?? "")],
    });

    /* ---------------------------------------------------------------- VIEW */
    if (ev === "view") {
      const day = dayKey(), hr = hourKey();
      const source = classifySource(b.ref, b.utm_source);
      const utmStr = [b.utm_source, b.utm_campaign].filter(Boolean).map((x) => clean(x, 30)).join(" / ");

      // visitante único: dedup exato via tabela; conta só quando é a 1ª vez
      const [uAll, uDay] = await db.batch([
        { sql: "INSERT OR IGNORE INTO visitors (vid, day) VALUES (?, 'all')", args: [vid] },
        { sql: "INSERT OR IGNORE INTO visitors (vid, day) VALUES (?, ?)", args: [vid, day] },
      ], "write");

      const stmts = [
        incC("pv:total"), incC("pv:day:" + day), incC("pv:hour:" + hr), incC("sess:total"),
        incD("geo:country", country), incD("dev:type", device), incD("dev:browser", browser),
        incD("dev:os", os), incD("src", source),
        incD("hod", hourOfDay()), incD("dow", weekdayIdx()),
      ];
      if (Number(uAll.rowsAffected) > 0) stmts.push(incC("uv:all"));
      if (Number(uDay.rowsAffected) > 0) stmts.push(incC("uv:day:" + day));
      if (!LITE) {
        if (region) stmts.push(incD("geo:region", region));
        if (cityMember) stmts.push(incD("geo:city", cityMember));
        if (lang) stmts.push(incD("lang", lang));
        const rh = refHost(b.ref); if (rh) stmts.push(incD("ref", rh));
        for (const k of ["campaign", "source", "medium", "content", "term"]) {
          const val = clean(b["utm_" + k], 40);
          if (val) stmts.push(incD("utm:" + k, val));
        }
        stmts.push(incD("landing", clean(b.path, 40) || "/"));
      }
      stmts.push({
        sql: `INSERT INTO sessions
                (sid,vid,started,last,country,region,city,device,browser,os,source,lang,ref,path,utm,section,scroll,secs,converted,exited,vw,sw)
              VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
              ON CONFLICT(sid) DO UPDATE SET last = excluded.last`,
        args: [
          sid, vid, now, now, country, geo.region || "", geo.city || "",
          device, browser, os, source, lang,
          clean(b.ref, 120), clean(b.path, 60) || "/", utmStr,
          "hero", 0, 0, 0, 0, clean(b.vw, 9), clean(b.sw, 9),
        ],
      });
      stmts.push(feedStmt(""));
      await db.batch(stmts, "write");
    }

    /* ---------------------------------------------------------------- PING */
    else if (ev === "ping") {
      const sec = SECTIONS.includes(b.section) ? b.section : "hero";
      await db.execute({
        sql: `INSERT INTO sessions (sid, last, section, scroll, secs) VALUES (?, ?, ?, ?, ?)
              ON CONFLICT(sid) DO UPDATE SET
                last = excluded.last, section = excluded.section,
                scroll = excluded.scroll, secs = excluded.secs`,
        args: [sid, now, sec, clampPct(b.scroll), Math.max(0, Math.round(Number(b.secs) || 0))],
      });
    }

    /* ----------------------------------------------------------------- SEC */
    else if (ev === "sec") {
      const name = clean(b.name, 12);
      if (SECTIONS.includes(name)) {
        await db.batch([
          incC("sec:" + name + ":total"),
          {
            sql: `INSERT INTO sessions (sid, last, section) VALUES (?, ?, ?)
                  ON CONFLICT(sid) DO UPDATE SET last = excluded.last, section = excluded.section`,
            args: [sid, now, name],
          },
          feedStmt(name),
        ], "write");
      }
    }

    /* -------------------------------------------------------------- SCROLL */
    else if (ev === "scroll") {
      const pct = clampPct(b.pct);
      const bucket = pct >= 100 ? 100 : pct >= 75 ? 75 : pct >= 50 ? 50 : pct >= 25 ? 25 : 0;
      const stmts = [{
        sql: "INSERT INTO sessions (sid, last) VALUES (?, ?) ON CONFLICT(sid) DO UPDATE SET last = excluded.last",
        args: [sid, now],
      }];
      if (bucket) stmts.push(incC("scroll:" + bucket + ":total"));
      stmts.push(feedStmt(bucket));
      await db.batch(stmts, "write");
    }

    /* ----------------------------------------------------------------- CTA */
    else if (ev === "cta") {
      const where = clean(b.where, 12) || "outro";
      const day = dayKey(), hr = hourKey();
      await db.batch([
        incC("cc:total"), incC("cc:day:" + day), incC("cc:hour:" + hr),
        incC("cta:" + where + ":total"),
        {
          sql: `INSERT INTO dims (dim, member, v)
                VALUES ('conv:src', COALESCE((SELECT source FROM sessions WHERE sid = ?), 'direto'), 1)
                ON CONFLICT(dim, member) DO UPDATE SET v = v + 1`,
          args: [sid],
        },
        incD("conv:country", country),
        {
          sql: `INSERT INTO sessions (sid, last, converted) VALUES (?, ?, 1)
                ON CONFLICT(sid) DO UPDATE SET last = excluded.last, converted = 1`,
          args: [sid, now],
        },
        feedStmt(where),
      ], "write");
    }

    /* ----------------------------------------------------------------- FAQ */
    else if (ev === "faq") {
      const q = Math.max(0, Math.min(30, Number(b.q) || 0));
      await db.batch([
        incC("faq:" + q + ":total"),
        { sql: "INSERT INTO sessions (sid, last) VALUES (?, ?) ON CONFLICT(sid) DO UPDATE SET last = excluded.last", args: [sid, now] },
        feedStmt(q),
      ], "write");
    }

    /* --------------------------------------------------------------- LEAVE */
    else if (ev === "leave") {
      const secs = Math.max(0, Math.min(7200, Math.round(Number(b.secs) || 0)));
      const ms = clampPct(b.maxScroll);
      const sb = ms >= 90 ? "90" : ms >= 70 ? "70" : ms >= 50 ? "50" : ms >= 25 ? "25" : "0";
      const stmts = [
        incC("dur:sum", secs), incC("dur:count"),
        incD("maxscroll", sb),
        {
          sql: `INSERT INTO sessions (sid, last, exited, secs) VALUES (?, ?, 1, ?)
                ON CONFLICT(sid) DO UPDATE SET last = excluded.last, exited = 1, secs = excluded.secs`,
          args: [sid, now, secs],
        },
        feedStmt(secs + "s / " + ms + "%"),
      ];
      if (ms < 15 && secs < 12) stmts.push(incC("bounce:total"));
      await db.batch(stmts, "write");
    }

    maybeCleanup(now);
    return done(204);
  } catch (e) {
    return done(204);
  }
}

/* -------------------------------------------------------------- limpeza */
async function maybeCleanup(now) {
  if (Math.random() > 0.02) return;
  const dayCut = "pv:day:" + dayKey(new Date(now - 45 * 864e5));
  const hourCut = hourKey(new Date(now - 3 * 864e5));
  const dayVisCut = dayKey(new Date(now - 45 * 864e5));
  try {
    await db.batch([
      { sql: "DELETE FROM feed WHERE id < (SELECT COALESCE(MAX(id), 0) - 400 FROM feed)" },
      { sql: "DELETE FROM sessions WHERE last < ?", args: [now - SESS_STALE_MS] },
      { sql: "DELETE FROM rl WHERE exp < ?", args: [now] },
      { sql: "DELETE FROM cache WHERE exp < ?", args: [now] },
      { sql: "DELETE FROM visitors WHERE day <> 'all' AND day < ?", args: [dayVisCut] },
      { sql: "DELETE FROM counters WHERE k LIKE 'pv:hour:%' AND k < ?", args: ["pv:hour:" + hourCut] },
      { sql: "DELETE FROM counters WHERE k LIKE 'cc:hour:%' AND k < ?", args: ["cc:hour:" + hourCut] },
      { sql: "DELETE FROM counters WHERE k LIKE 'pv:day:%' AND k < ?", args: [dayCut] },
      { sql: "DELETE FROM counters WHERE k LIKE 'uv:day:%' AND k < ?", args: ["uv:day:" + dayVisCut] },
      { sql: "DELETE FROM counters WHERE k LIKE 'cc:day:%' AND k < ?", args: ["cc:day:" + dayVisCut] },
    ], "write");
  } catch {}
}

function clampPct(v) {
  const n = Math.round(Number(v) || 0);
  return n < 0 ? 0 : n > 100 ? 100 : n;
}
function refHost(ref) {
  if (!ref) return "";
  try {
    return new URL(ref).hostname.replace(/^www\./, "").toLowerCase().slice(0, 40);
  } catch { return ""; }
}
