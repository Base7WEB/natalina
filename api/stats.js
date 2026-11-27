// GET /api/stats        -> painel completo (cacheado ~180s na tabela `cache`)
// GET /api/stats?rt=1    -> só o tempo real (online + sessões + feed), cache ~30s
// Protegido por ADMIN_TOKEN.
import {
  db, dbReady, ensureSchema, cacheGet, cacheSet, timingSafeEq,
  lastDays, lastHours, dayKey, ONLINE_WINDOW_MS, SECTIONS, SECTION_LABEL,
} from "./_lib.js";

const num = (v) => (v == null || v === "" ? 0 : Number(v) || 0);
const round1 = (n) => Math.round(n * 10) / 10;
const CACHE_KEY = "stats:cache";
const CACHE_TTL = 180;      // painel completo: reconstrói no máx. a cada 3 min
const RT_CACHE_KEY = "stats:rt";
const RT_CACHE_TTL = 30;    // tempo real: reconstrói no máx. a cada 30 s

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  const expected = process.env.ADMIN_TOKEN || "";
  const auth = req.headers.authorization || "";
  const provided =
    (auth.startsWith("Bearer ") ? auth.slice(7) : "") ||
    (req.query && (req.query.key || req.query.token)) || "";
  if (!expected) return res.status(500).json({ ok: false, error: "ADMIN_TOKEN não configurado nas variáveis de ambiente da Vercel." });
  if (!provided || !timingSafeEq(provided, expected)) return res.status(401).json({ ok: false, error: "não autorizado" });
  if (!dbReady) return res.status(500).json({ ok: false, error: "Turso não configurado — falta definir TURSO_DATABASE_URL / TURSO_AUTH_TOKEN na Vercel." });

  try {
    await ensureSchema();
    const now = Date.now();

    if (req.query && req.query.rt) {
      return res.status(200).json({ ok: true, serverTime: now, realtime: await realtime(now) });
    }

    const cached = await cacheGet(CACHE_KEY);
    if (cached) {
      const obj = typeof cached === "string" ? JSON.parse(cached) : cached;
      obj.cached = true;
      return res.status(200).json(obj);
    }

    const full = await build(now);
    cacheSet(CACHE_KEY, JSON.stringify(full), CACHE_TTL).catch(() => {});
    return res.status(200).json(full);
  } catch (e) {
    return res.status(500).json({ ok: false, error: String((e && e.message) || e) });
  }
}

/* ------------------------------------------------------------- contadores */
async function getCounters(keys) {
  const uniq = [...new Set(keys)];
  const map = new Map();
  for (let i = 0; i < uniq.length; i += 240) {
    const chunk = uniq.slice(i, i + 240);
    const rs = await db.execute({
      sql: `SELECT k, v FROM counters WHERE k IN (${chunk.map(() => "?").join(",")})`,
      args: chunk,
    });
    for (const r of rs.rows) map.set(String(r.k), num(r.v));
  }
  return (k) => map.get(k) || 0;
}

const DIM_SPECS = [
  ["src", 20], ["conv:src", 20], ["ref", 20], ["utm:campaign", 20], ["utm:source", 20],
  ["utm:medium", 20], ["landing", 20], ["geo:country", 30], ["geo:region", 30], ["geo:city", 30],
  ["dev:type", 10], ["dev:browser", 12], ["dev:os", 10], ["lang", 20], ["conv:country", 30],
  ["maxscroll", 10], ["hod", 24], ["dow", 7],
];
async function getDims() {
  const rows = await db.batch(
    DIM_SPECS.map(([dim, lim]) => ({
      sql: "SELECT member, v FROM dims WHERE dim = ? ORDER BY v DESC LIMIT ?",
      args: [dim, lim],
    })),
    "read"
  );
  const D = {};
  DIM_SPECS.forEach(([dim], i) => {
    D[dim] = (rows[i].rows || []).map((r) => [String(r.member), num(r.v)]);
  });
  return D;
}

/* ------------------------------------------------ só o tempo real (leve) */
// cacheado ~30s: não importa quantas abas do painel nem de quanto em quanto
// atualizam — o custo em leituras fica limitado.
async function realtime(now) {
  const hit = await cacheGet(RT_CACHE_KEY);
  if (hit) return typeof hit === "string" ? JSON.parse(hit) : hit;
  const rt = await buildRealtime(now);
  cacheSet(RT_CACHE_KEY, JSON.stringify(rt), RT_CACHE_TTL).catch(() => {});
  return rt;
}

async function buildRealtime(now) {
  const cutoff = now - ONLINE_WINDOW_MS;
  const [onlineRs, sessRs, feedRs] = await db.batch([
    { sql: "SELECT COUNT(*) AS n FROM sessions WHERE last > ? AND exited = 0", args: [cutoff] },
    { sql: "SELECT * FROM sessions WHERE last > ? AND exited = 0 ORDER BY last DESC LIMIT 15", args: [cutoff] },
    { sql: "SELECT t, ev, s, c, ct, d, br, src, x FROM feed ORDER BY id DESC LIMIT 50", args: [] },
  ], "read");

  const online = num(onlineRs.rows[0] && onlineRs.rows[0].n);
  const sessions = (sessRs.rows || []).map((h) => ({
    sid: String(h.sid || "").slice(0, 8),
    vid: String(h.vid || "").slice(0, 8),
    country: h.country || "??", region: h.region || "", city: h.city || "",
    device: h.device || "?", browser: h.browser || "?", os: h.os || "?",
    source: h.source || "direto",
    section: h.section || "hero",
    sectionLabel: SECTION_LABEL[h.section] || h.section || "Topo",
    scroll: num(h.scroll), secs: num(h.secs),
    ageSec: Math.max(0, Math.round((now - num(h.last)) / 1000)),
    converted: num(h.converted) === 1,
    path: h.path || "/", utm: h.utm || "", ref: String(h.ref || "").slice(0, 80),
  })).sort((a, b) => a.ageSec - b.ageSec);

  const feed = (feedRs.rows || []).map((r) => ({
    t: num(r.t), ev: r.ev, s: r.s, c: r.c, ct: r.ct, d: r.d, br: r.br, src: r.src, x: r.x,
  }));

  return { online, sessions, feed };
}

/* --------------------------------------------------- painel completo */
async function build(now) {
  const days = lastDays(30);
  const hours = lastHours(24);
  const today = dayKey();
  const CTAS = ["hero", "offer", "kit", "final", "sticky", "nav", "outro"];

  const cKeys = [
    "pv:total", "sess:total", "cc:total", "bounce:total", "dur:sum", "dur:count", "bots",
    "uv:all", "pv:day:" + today, "uv:day:" + today, "cc:day:" + today,
    "sec:offer:total", "scroll:100:total",
  ];
  for (const d of days) cKeys.push("pv:day:" + d, "uv:day:" + d, "cc:day:" + d);
  for (const h of hours) cKeys.push("pv:hour:" + h, "cc:hour:" + h);
  for (const s of SECTIONS) cKeys.push("sec:" + s + ":total");
  for (const d of [25, 50, 75, 100]) cKeys.push("scroll:" + d + ":total");
  for (const c of CTAS) cKeys.push("cta:" + c + ":total");
  for (let i = 0; i < 10; i++) cKeys.push("faq:" + i + ":total");

  const [g, D] = await Promise.all([getCounters(cKeys), getDims()]);

  const pvTotal = g("pv:total"), sessTotal = g("sess:total"), ccTotal = g("cc:total");
  const bounceTotal = g("bounce:total"), durSum = g("dur:sum"), durCount = g("dur:count"), bots = g("bots");
  const uniqueAll = g("uv:all");
  const pvToday = g("pv:day:" + today), uniqToday = g("uv:day:" + today), ccToday = g("cc:day:" + today);
  const secOffer = g("sec:offer:total"), scroll100 = g("scroll:100:total");

  const dayViews = days.map((d) => g("pv:day:" + d));
  const dayUnique = days.map((d) => g("uv:day:" + d));
  const dayCheckout = days.map((d) => g("cc:day:" + d));
  const hourViews = hours.map((h) => g("pv:hour:" + h));
  const hourCheckout = hours.map((h) => g("cc:hour:" + h));

  const sections = SECTIONS.map((name) => {
    const count = g("sec:" + name + ":total");
    return { name, label: SECTION_LABEL[name] || name, count, pct: pvTotal ? round1((count / pvTotal) * 100) : 0 };
  });
  const scrollDepth = [25, 50, 75, 100].map((pct) => ({ pct, count: g("scroll:" + pct + ":total") }));
  const cta = CTAS.map((where) => ({ where, count: g("cta:" + where + ":total") })).filter((c) => c.count > 0 || c.where !== "outro");
  const faq = [];
  for (let i = 0; i < 10; i++) { const c = g("faq:" + i + ":total"); if (c > 0) faq.push({ q: i, count: c }); }

  const hodPairs = D["hod"] || [], dowPairs = D["dow"] || [];
  const hod = Array.from({ length: 24 }, (_, i) => { const f = hodPairs.find(([m]) => Number(m) === i); return f ? f[1] : 0; });
  const dow = Array.from({ length: 7 }, (_, i) => { const f = dowPairs.find(([m]) => Number(m) === i); return f ? f[1] : 0; });

  const funnel = [
    { step: "Visitas", count: pvTotal },
    { step: "Viu a oferta", count: secOffer },
    { step: "Rolou até o fim", count: scroll100 },
    { step: "Clicou no checkout", count: ccTotal },
  ].map((s, i, arr) => ({
    ...s,
    pctOfTop: pvTotal ? round1((s.count / pvTotal) * 100) : 0,
    dropFromPrev: i === 0 ? 0 : round1(arr[i - 1].count ? ((arr[i - 1].count - s.count) / arr[i - 1].count) * 100 : 0),
  }));

  return {
    ok: true,
    serverTime: now,
    realtime: await realtime(now),
    totals: {
      views: pvTotal, sessions: sessTotal, unique: uniqueAll, checkout: ccTotal,
      bounce: bounceTotal,
      bounceRate: sessTotal ? round1((bounceTotal / sessTotal) * 100) : 0,
      convRate: pvTotal ? round1((ccTotal / pvTotal) * 100) : 0,
      avgDurationSec: durCount ? Math.round(durSum / durCount) : 0,
      bots,
    },
    today: { views: pvToday, unique: uniqToday, checkout: ccToday },
    series: {
      days: {
        labels: days.map((d) => d.slice(8) + "/" + d.slice(5, 7)),
        views: dayViews, unique: dayUnique, checkout: dayCheckout,
      },
      hours: {
        labels: hours.map((h) => h.slice(11) + "h"),
        views: hourViews, checkout: hourCheckout,
      },
    },
    funnel,
    sections,
    scrollDepth,
    maxScroll: (D["maxscroll"] || []).map(([b, c]) => ({ bucket: Number(b), count: c })).sort((a, b) => a.bucket - b.bucket),
    acquisition: {
      sources: D["src"] || [], convSources: D["conv:src"] || [], referrers: D["ref"] || [],
      utm: { campaign: D["utm:campaign"] || [], source: D["utm:source"] || [], medium: D["utm:medium"] || [] },
      landing: D["landing"] || [],
    },
    audience: {
      countries: D["geo:country"] || [], regions: D["geo:region"] || [],
      cities: (D["geo:city"] || []).map(([m, c]) => [m.replace("|", ", "), c]),
      devices: D["dev:type"] || [], browsers: D["dev:browser"] || [], os: D["dev:os"] || [],
      langs: D["lang"] || [], convByCountry: D["conv:country"] || [],
    },
    content: { cta, faq },
    time: { hourOfDay: hod, dayOfWeek: dow },
  };
}
