// Helpers compartilhados pelas functions /api/*  (Turso / libSQL + parsing).
import { createClient } from "@libsql/client";

const url =
  process.env.TURSO_DATABASE_URL ||
  process.env.TURSO_DB_URL ||
  process.env.LIBSQL_URL ||
  "";
const authToken =
  process.env.TURSO_AUTH_TOKEN ||
  process.env.TURSO_TOKEN ||
  process.env.LIBSQL_AUTH_TOKEN ||
  "";

export const dbReady = Boolean(url);
export const db = dbReady ? createClient({ url, authToken }) : null;

/* ---------------------------------------------------------------- schema */
const SCHEMA = `
CREATE TABLE IF NOT EXISTS counters (
  k TEXT PRIMARY KEY,
  v INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS dims (
  dim    TEXT NOT NULL,
  member TEXT NOT NULL,
  v      INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (dim, member)
);
CREATE INDEX IF NOT EXISTS idx_dims_dim_v ON dims (dim, v DESC);
CREATE TABLE IF NOT EXISTS sessions (
  sid TEXT PRIMARY KEY,
  vid TEXT, started INTEGER, last INTEGER,
  country TEXT, region TEXT, city TEXT,
  device TEXT, browser TEXT, os TEXT,
  source TEXT, lang TEXT, ref TEXT, path TEXT, utm TEXT,
  section TEXT, scroll INTEGER DEFAULT 0, secs INTEGER DEFAULT 0,
  converted INTEGER DEFAULT 0, exited INTEGER DEFAULT 0,
  vw TEXT, sw TEXT
);
CREATE INDEX IF NOT EXISTS idx_sessions_last ON sessions (last);
CREATE TABLE IF NOT EXISTS feed (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  t INTEGER, ev TEXT, s TEXT, c TEXT, ct TEXT, d TEXT, br TEXT, src TEXT, x TEXT
);
CREATE TABLE IF NOT EXISTS visitors (
  vid TEXT NOT NULL,
  day TEXT NOT NULL,
  PRIMARY KEY (vid, day)
);
CREATE TABLE IF NOT EXISTS rl (
  ip TEXT PRIMARY KEY, n INTEGER NOT NULL, exp INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS cache (
  k TEXT PRIMARY KEY, v TEXT, exp INTEGER
);
`;

let schemaReady = null;
export async function ensureSchema() {
  if (!db) return;
  if (!schemaReady) {
    schemaReady = db.executeMultiple(SCHEMA).catch((e) => { schemaReady = null; throw e; });
  }
  return schemaReady;
}

/* ---------------------------------------------------- cache (tabela cache) */
export async function cacheGet(k) {
  try {
    const rs = await db.execute({
      sql: "SELECT v FROM cache WHERE k = ? AND exp > ?",
      args: [k, Date.now()],
    });
    return rs.rows.length ? rs.rows[0].v : null;
  } catch { return null; }
}
export async function cacheSet(k, v, ttlSec) {
  try {
    await db.execute({
      sql: "INSERT INTO cache (k, v, exp) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, exp = excluded.exp",
      args: [k, typeof v === "string" ? v : JSON.stringify(v), Date.now() + ttlSec * 1000],
    });
  } catch {}
}

/* --------------------------------------------- statements de contador/dim */
export const incC = (k, n = 1) => ({
  sql: "INSERT INTO counters (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = v + ?",
  args: [String(k), n, n],
});
export const incD = (dim, member, n = 1) => ({
  sql: "INSERT INTO dims (dim, member, v) VALUES (?, ?, ?) ON CONFLICT(dim, member) DO UPDATE SET v = v + ?",
  args: [String(dim), String(member), n, n],
});

/* ---------------------------------------------------------------- datas (BRT) */
const FMT = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Sao_Paulo",
  year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", hourCycle: "h23", weekday: "short",
});
function partsOf(d) {
  const p = {};
  for (const { type, value } of FMT.formatToParts(d)) p[type] = value;
  return p;
}
export function dayKey(d = new Date()) {
  const p = partsOf(d);
  return `${p.year}-${p.month}-${p.day}`;
}
export function hourKey(d = new Date()) {
  const p = partsOf(d);
  return `${p.year}-${p.month}-${p.day}-${p.hour}`;
}
export function hourOfDay(d = new Date()) {
  return Number(partsOf(d).hour);
}
export function weekdayIdx(d = new Date()) {
  const map = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return map[partsOf(d).weekday] ?? 0;
}
export function lastDays(n) {
  const out = [];
  const now = Date.now();
  for (let i = n - 1; i >= 0; i--) out.push(dayKey(new Date(now - i * 864e5)));
  return out;
}
export function lastHours(n) {
  const out = [];
  const now = Date.now();
  for (let i = n - 1; i >= 0; i--) out.push(hourKey(new Date(now - i * 36e5)));
  return out;
}

/* -------------------------------------------------------------------- texto */
export function clean(v, max = 60) {
  if (v == null) return "";
  let s = String(v);
  try { s = decodeURIComponent(s); } catch {}
  return s.replace(/[^\p{L}\p{N} ._'\-/]/gu, "").trim().slice(0, max);
}

/* ---------------------------------------------------------------------- geo */
export function geoFromReq(req) {
  const h = req.headers || {};
  return {
    country: clean(h["x-vercel-ip-country"], 2).toUpperCase(),
    region: clean(h["x-vercel-ip-country-region"], 8).toUpperCase(),
    city: clean(h["x-vercel-ip-city"], 48),
  };
}
export function clientIp(req) {
  const h = req.headers || {};
  return (
    (h["x-real-ip"] || "").toString() ||
    (h["x-forwarded-for"] || "").toString().split(",")[0].trim() ||
    "0.0.0.0"
  ).slice(0, 45);
}

/* ------------------------------------------------- user-agent -> dev/os/nav */
export function parseUA(ua = "") {
  ua = String(ua);
  const u = ua.toLowerCase();
  let device = "desktop";
  if (/ipad|tablet|playbook|silk|(android(?!.*mobile))/.test(u)) device = "tablet";
  else if (/mobi|iphone|ipod|android.*mobile|blackberry|iemobile|opera mini/.test(u))
    device = "mobile";

  let os = "outro";
  if (/windows nt/.test(u)) os = "Windows";
  else if (/android/.test(u)) os = "Android";
  else if (/iphone|ipad|ipod/.test(u)) os = "iOS";
  else if (/mac os x/.test(u)) os = "macOS";
  else if (/linux/.test(u)) os = "Linux";
  else if (/cros/.test(u)) os = "ChromeOS";

  let browser = "outro";
  if (/edg\//.test(u)) browser = "Edge";
  else if (/opr\/|opera/.test(u)) browser = "Opera";
  else if (/samsungbrowser/.test(u)) browser = "Samsung";
  else if (/firefox|fxios/.test(u)) browser = "Firefox";
  else if (/chrome|crios/.test(u) && !/edg\//.test(u)) browser = "Chrome";
  else if (/safari/.test(u) && /version\//.test(u)) browser = "Safari";

  const bot = /bot|crawler|spider|crawling|facebookexternalhit|preview|slurp|lighthouse|headless/.test(u);
  return { device, os, browser, bot };
}

/* --------------------------------------------- classificação de origem/fonte */
export function classifySource(ref, utmSource) {
  const s = clean(utmSource, 30).toLowerCase();
  if (s) return s;
  if (!ref) return "direto";
  let host = "";
  try { host = new URL(ref).hostname.replace(/^www\./, "").toLowerCase(); } catch { return "outro"; }
  const map = [
    ["instagram", ["instagram.com", "l.instagram.com", "ig.me"]],
    ["facebook", ["facebook.com", "l.facebook.com", "fb.me", "m.facebook.com", "lm.facebook.com"]],
    ["whatsapp", ["whatsapp.com", "wa.me", "l.wa.me", "api.whatsapp.com"]],
    ["google", ["google.", "google.com", "googleadservices.com", "googlesyndication.com"]],
    ["tiktok", ["tiktok.com", "vt.tiktok.com"]],
    ["youtube", ["youtube.com", "youtu.be"]],
    ["bing", ["bing.com"]],
    ["kwai", ["kwai.com", "kwai-video.com"]],
    ["telegram", ["t.me", "telegram.me"]],
    ["email", ["mail.google.com", "outlook.", "mail.yahoo."]],
  ];
  for (const [name, hosts] of map)
    if (hosts.some((hh) => host.includes(hh))) return name;
  return host.slice(0, 30) || "outro";
}

/* ------------------------------------------------------------------- comum */
export function readBody(req) {
  const b = req.body;
  if (!b) return {};
  if (typeof b === "string") { try { return JSON.parse(b); } catch { return {}; } }
  if (typeof b === "object") return b;
  return {};
}
export function timingSafeEq(a, b) {
  a = String(a); b = String(b);
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export const ONLINE_WINDOW_MS = 150 * 1000;   // online = evento nos últimos 150s
export const SESS_STALE_MS = 6 * 60 * 60 * 1000; // sessões mais velhas que 6h são varridas

export const SECTIONS = [
  "hero", "manifesto", "showcase", "reel",
  "details", "kit", "offer", "social", "trust", "faq", "final",
];
export const SECTION_LABEL = {
  hero: "Topo", manifesto: "Manifesto", showcase: "Protagonista", reel: "Detalhes",
  details: "Diferenciais", kit: "Kit", offer: "Oferta", social: "Depoimentos",
  trust: "Confiança", faq: "FAQ", final: "CTA final",
};
