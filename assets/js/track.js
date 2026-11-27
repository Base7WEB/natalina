/* ============================================================================
 *  VÉSPER / CharmDecor — rastreamento 1st-party para o painel /admin
 *  Independente do main.js. Só envia eventos para /api/track (mesmo domínio).
 * ========================================================================== */
(function () {
  "use strict";

  var API = "/api/track";
  var qp = new URLSearchParams(location.search);

  // não rastrear: painel admin, ?notrack, ou opt-out salvo
  if (/\/admin(\.html)?$/i.test(location.pathname)) return;
  if (qp.has("notrack")) return;
  try { if (localStorage.getItem("vp.notrack") === "1") return; } catch (e) {}

  /* ------------------------------------------------------------------ ids */
  function uuid() {
    try { if (crypto && crypto.randomUUID) return crypto.randomUUID(); } catch (e) {}
    return "x" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  }
  function persist(store, key) {
    try {
      var v = store.getItem(key);
      if (!v) { v = uuid(); store.setItem(key, v); }
      return v;
    } catch (e) { return uuid(); }
  }
  var vid = persist(localStorage, "vp.vid");
  var sid = persist(sessionStorage, "vp.sid");

  /* ------------------------------------------------------------- contexto */
  var startedAt = Date.now();
  var maxScroll = 0;
  var curSection = "hero";
  var SECTIONS = ["hero", "manifesto", "showcase", "reel", "details", "kit",
                  "offer", "social", "trust", "faq", "final"];

  function scrollPct() {
    var h = document.documentElement;
    var total = (h.scrollHeight - h.clientHeight) || 1;
    var p = Math.round((h.scrollTop || window.pageYOffset || 0) / total * 100);
    return p < 0 ? 0 : p > 100 ? 100 : p;
  }
  function secsOnPage() { return Math.round((Date.now() - startedAt) / 1000); }

  /* -------------------------------------------------------------- enviar */
  function send(ev, extra) {
    var body = {
      ev: ev, vid: vid, sid: sid,
      path: location.pathname,
      section: curSection,
      scroll: scrollPct(),
      secs: secsOnPage(),
    };
    if (extra) for (var kk in extra) body[kk] = extra[kk];
    var json = JSON.stringify(body);
    try {
      if (navigator.sendBeacon) {
        var blob = new Blob([json], { type: "application/json" });
        if (navigator.sendBeacon(API, blob)) return;
      }
    } catch (e) {}
    try {
      fetch(API, {
        method: "POST", keepalive: true,
        headers: { "content-type": "application/json" },
        body: json,
      });
    } catch (e) {}
  }

  function once(key, fn) {
    var k = "vp.once." + key;
    try {
      if (sessionStorage.getItem(k)) return;
      sessionStorage.setItem(k, "1");
    } catch (e) {}
    fn();
  }

  /* ---------------------------------------------------------------- VIEW */
  once("view", function () {
    send("view", {
      ref: document.referrer || "",
      lang: (navigator.language || "").toLowerCase(),
      vw: innerWidth + "x" + innerHeight,
      sw: (screen && screen.width ? screen.width + "x" + screen.height : ""),
      utm_source: qp.get("utm_source") || "",
      utm_medium: qp.get("utm_medium") || "",
      utm_campaign: qp.get("utm_campaign") || "",
      utm_content: qp.get("utm_content") || "",
      utm_term: qp.get("utm_term") || "",
    });
  });

  /* ----------------------------------------------------------- HEARTBEAT */
  var hb = null, beats = 0;
  var HB_MS = 60000;   // 1 ping por minuto (era 25s — metade do custo no Redis)
  var HB_MAX = 30;     // para depois de ~30 min (aba provavelmente abandonada)
  function beat() {
    send("ping");
    if (++beats >= HB_MAX) stopHB();
  }
  function startHB() { if (!hb && beats < HB_MAX) { beat(); hb = setInterval(beat, HB_MS); } }
  function stopHB() { if (hb) { clearInterval(hb); hb = null; } }
  startHB();
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stopHB(); else startHB();
  });

  /* ------------------------------------------------------ scroll + seção */
  var lastMilestone = 0;
  function onScroll() {
    var p = scrollPct();
    if (p > maxScroll) maxScroll = p;
    [25, 50, 75, 100].forEach(function (m) {
      if (p >= m && lastMilestone < m) {
        lastMilestone = m;
        once("scroll" + m, function () { send("scroll", { pct: m }); });
      }
    });
  }
  var st;
  window.addEventListener("scroll", function () {
    clearTimeout(st); st = setTimeout(onScroll, 180);
  }, { passive: true });

  // seções: qual está no centro da viewport + evento "sec" na 1ª vez
  function sectionName(el) {
    for (var i = 0; i < SECTIONS.length; i++)
      if (el.classList.contains(SECTIONS[i])) return SECTIONS[i];
    return null;
  }
  function initSections() {
    var els = [].slice.call(document.querySelectorAll("main > section"));
    els.forEach(function (el) {
      var name = sectionName(el);
      if (!name) return;
      // dispara quando a seção ocupa a faixa central da tela
      // (funciona mesmo em seções muito altas, tipo o "reel")
      var io = new IntersectionObserver(function (ents) {
        ents.forEach(function (en) {
          if (en.isIntersecting) {
            once("sec." + name, function () { send("sec", { name: name }); });
          }
        });
      }, { threshold: 0, rootMargin: "-35% 0px -35% 0px" });
      io.observe(el);
    });
    // seção atual (centro da tela) — atualiza curSection para os pings
    setInterval(function () {
      var mid = innerHeight / 2, best = null, bestD = 1e9;
      els.forEach(function (el) {
        var n = sectionName(el); if (!n) return;
        var r = el.getBoundingClientRect();
        if (r.top <= mid && r.bottom >= mid) { best = n; bestD = 0; }
        else {
          var d = Math.min(Math.abs(r.top - mid), Math.abs(r.bottom - mid));
          if (d < bestD) { bestD = d; best = n; }
        }
      });
      if (best) curSection = best;
    }, 2000);
  }

  /* --------------------------------------------------------------- CTA */
  function ctaWhere(el) {
    if (el.closest(".sticky-cta")) return "sticky";
    if (el.closest(".head")) return "nav";
    if (el.closest(".hero")) return "hero";
    if (el.closest(".offer")) return "offer";
    if (el.closest(".kit")) return "kit";
    if (el.closest(".final")) return "final";
    return "outro";
  }
  document.addEventListener("click", function (e) {
    var cta = e.target.closest && e.target.closest("[data-cta]");
    if (cta) send("cta", { where: ctaWhere(cta) });
    var faq = e.target.closest && e.target.closest(".faq__q");
    if (faq) {
      var list = [].slice.call(document.querySelectorAll(".faq__q"));
      var idx = list.indexOf(faq);
      // conta como "abriu" quando estava fechado
      if (faq.getAttribute("aria-expanded") !== "true") send("faq", { q: idx < 0 ? 0 : idx });
    }
  }, true);

  /* -------------------------------------------------------------- LEAVE */
  var left = false;
  function leave() {
    if (left) return; left = true;
    stopHB();
    send("leave", { secs: secsOnPage(), maxScroll: maxScroll });
  }
  window.addEventListener("pagehide", leave);
  window.addEventListener("beforeunload", leave);

  /* --------------------------------------------------------------- init */
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", initSections);
  else initSections();
})();
