/* Painel de métricas CharmDecor — lógica do dashboard */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var KKEY = "vp.admkey";
  var KEY = "";
  try { KEY = localStorage.getItem(KKEY) || ""; } catch (e) {}

  var REFRESH_MS = 90000;   // painel completo (dados históricos mudam devagar)
  var PULSE_MS = 60000;     // só o tempo real (online + sessões + feed)
  var IDLE_MS = 5 * 60 * 1000;  // pausa o auto-refresh após 5 min sem interação
  var auto = true, timer = null, pulseTimer = null, charts = {};
  var lastActivity = Date.now(), idle = false;
  // paleta neon (tema hacker)
  var CY = "#2ee6c9", PU = "#a78bfa", GR = "#4ade80", AM = "#fbbf24", RD = "#fb7185", BL = "#38bdf8";
  var DIM = "#6b8194", GRID = "rgba(46,230,201,.08)";
  var PALETTE = [CY, PU, AM, BL, GR, RD, "#f0abfc", "#7dd3fc", "#a3e635", "#fda4af"];

  // defaults do Chart.js p/ tema escuro
  if (window.Chart) {
    Chart.defaults.color = DIM;
    Chart.defaults.font.family = "'JetBrains Mono', ui-monospace, monospace";
    Chart.defaults.font.size = 10;
    Chart.defaults.borderColor = GRID;
  }
  // brilho nas linhas
  var glowPlugin = {
    id: "glow",
    beforeDatasetDraw: function (c, args) {
      if (args.meta && args.meta.type === "line") {
        c.ctx.save();
        c.ctx.shadowColor = (args.meta.dataset && args.meta.dataset.options.borderColor) || CY;
        c.ctx.shadowBlur = 10;
      }
    },
    afterDatasetDraw: function (c, args) {
      if (args.meta && args.meta.type === "line") c.ctx.restore();
    },
  };
  if (window.Chart) Chart.register(glowPlugin);

  var CNAME = { BR: "Brasil", PT: "Portugal", US: "EUA", AR: "Argentina", ES: "Espanha",
    FR: "França", DE: "Alemanha", GB: "Reino Unido", IT: "Itália", CL: "Chile",
    UY: "Uruguai", PY: "Paraguai", MX: "México", CO: "Colômbia", CA: "Canadá", JP: "Japão",
    "??": "desconhecido", "": "desconhecido" };
  function flag(cc) {
    if (!cc || cc.length !== 2 || /[^A-Z]/.test(cc)) return "🌐";
    return String.fromCodePoint.apply(null, cc.split("").map(function (c) { return 127397 + c.charCodeAt(0); }));
  }
  function countryLabel(cc) { return flag(cc) + " " + (CNAME[cc] || cc || "?"); }
  function fmt(n) { return (Number(n) || 0).toLocaleString("pt-BR"); }
  function dur(s) { s = Number(s) || 0; if (s < 60) return s + "s"; var m = Math.floor(s / 60); return m + "m" + (s % 60 ? " " + (s % 60) + "s" : ""); }
  function ago(t) {
    var d = Math.max(0, Math.round((Date.now() - t) / 1000));
    if (d < 60) return "há " + d + "s";
    if (d < 3600) return "há " + Math.floor(d / 60) + "min";
    return "há " + Math.floor(d / 3600) + "h";
  }
  var EVLABEL = { view: "visita", ping: "ping", sec: "seção", scroll: "rolagem", cta: "checkout", faq: "FAQ", leave: "saiu" };

  /* ---------------------------------------------------------------- auth */
  $("#loginForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var v = $("#pw").value.trim();
    if (!v) return;
    KEY = v;
    $("#loginErr").textContent = "verificando...";
    load(true);
  });
  $("#logoutBtn").addEventListener("click", function () {
    try { localStorage.removeItem(KKEY); } catch (e) {}
    location.reload();
  });

  function showLogin(msg) {
    $("#app").classList.add("hidden");
    $("#login").classList.remove("hidden");
    $("#loginErr").textContent = msg || "";
    stopTimer();
  }
  function showApp() {
    $("#login").classList.add("hidden");
    $("#app").classList.remove("hidden");
  }

  /* ---------------------------------------------------------------- tabs */
  $$("#tabs button").forEach(function (b) {
    b.addEventListener("click", function () {
      $$("#tabs button").forEach(function (x) { x.classList.toggle("on", x === b); });
      var t = b.dataset.tab;
      $$("[data-panel]").forEach(function (p) { p.classList.toggle("hidden", p.dataset.panel !== t); });
    });
  });

  /* ------------------------------------------------------------- refresh */
  $("#refreshBtn").addEventListener("click", function () { load(); });
  $("#autoBtn").addEventListener("click", function () {
    auto = !auto;
    $("#autoBtn").textContent = "Auto: " + (auto ? "ligado" : "desligado");
    if (auto) startTimer(); else stopTimer();
  });
  function startTimer() {
    stopTimer();
    if (!auto) return;
    timer = setInterval(tickFull, REFRESH_MS);
    pulseTimer = setInterval(tickPulse, PULSE_MS);
  }
  function stopTimer() {
    if (timer) { clearInterval(timer); timer = null; }
    if (pulseTimer) { clearInterval(pulseTimer); pulseTimer = null; }
  }
  // não gasta comandos do Redis enquanto ninguém está olhando
  function isIdle() {
    if (Date.now() - lastActivity <= IDLE_MS) return false;
    if (!idle) {
      idle = true;
      var m = $("#meta");
      if (m) m.innerHTML = '<span class="idle-tag">⏸ pausado — mexa o mouse para retomar</span>';
    }
    return true;
  }
  function tickFull() { if (!isIdle()) load(); }
  function tickPulse() { if (!isIdle()) pulse(); }
  function bump() {
    lastActivity = Date.now();
    if (idle) { idle = false; if (auto && !document.hidden) { load(); startTimer(); } }
  }
  ["mousemove", "keydown", "click", "scroll", "touchstart"].forEach(function (ev) {
    window.addEventListener(ev, bump, { passive: true });
  });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stopTimer();
    else if (auto) { lastActivity = Date.now(); idle = false; load(); startTimer(); }
  });

  // pulso rápido: só o tempo real
  function pulse() {
    fetch("/api/stats?rt=1&_=" + Date.now(), { headers: { Authorization: "Bearer " + KEY } })
      .then(function (r) { return r.status === 200 ? r.json() : null; })
      .then(function (d) { if (d && d.ok && d.realtime) { syncMeta(d.realtime); renderRealtime(d.realtime); } })
      .catch(function () {});
  }

  var serieMode = "days";
  $("#serieToggle").addEventListener("click", function () {
    serieMode = serieMode === "days" ? "hours" : "days";
    $("#serieToggle").textContent = serieMode === "days" ? "ver por hora" : "ver por dia";
    if (lastData) renderDaysChart(lastData);
  });

  /* --------------------------------------------------------------- load */
  var lastData = null;
  function load(fromLogin) {
    fetch("/api/stats?_=" + Date.now(), { headers: { Authorization: "Bearer " + KEY } })
      .then(function (r) {
        if (r.status === 401) { showLogin("Senha incorreta."); return null; }
        return r.json();
      })
      .then(function (d) {
        if (!d) return;
        if (!d.ok) {
          if (fromLogin) showLogin(d.error || "erro");
          else $("#meta").textContent = "erro: " + (d.error || "");
          return;
        }
        try { localStorage.setItem(KKEY, KEY); } catch (e) {}
        showApp();
        lastData = d;
        render(d);
        startTimer();
      })
      .catch(function (err) {
        if (fromLogin) showLogin("falha de conexão");
        else $("#meta").textContent = "sem conexão";
      });
  }

  /* -------------------------------------------------- tempo real (parcial) */
  function syncMeta(rt) {
    var el = $("#meta");
    if (el) el.innerHTML = '<span class="live-dot"></span><b>' + fmt(rt.online) +
      "</b> ONLINE · SYNC " + new Date().toLocaleTimeString("pt-BR");
    var s = $("#lastSync"); if (s) s.textContent = new Date().toLocaleTimeString("pt-BR");
  }
  function renderRealtime(rt) {
    setN("#rtOnline", rt.online);
    renderSessions(rt.sessions);
    renderFeed(rt.feed);
  }

  /* -------------------------------------------------------------- render */
  function render(d) {
    var t = d.totals, td = d.today;
    syncMeta(d.realtime);
    renderRealtime(d.realtime);
    setN("#rtViews", td.views); setN("#rtUniq", td.unique); setN("#rtCk", td.checkout);

    // visão geral
    setN("#ovViews", t.views); $("#ovViewsSub").textContent = "hoje: " + fmt(td.views);
    setN("#ovUniq", t.unique); setN("#ovSess", t.sessions); setN("#ovCk", t.checkout);
    $("#ovConv").textContent = t.convRate + "%";
    $("#ovDur").textContent = dur(t.avgDurationSec);
    $("#ovBounce").textContent = t.bounceRate + "%";
    setN("#ovBots", t.bots);
    renderDaysChart(d);

    // funil
    renderFunnel(d.funnel);
    renderSecList(d.sections);
    barChart("chScroll", d.scrollDepth.map(function (x) { return x.pct + "%"; }),
      d.scrollDepth.map(function (x) { return x.count; }), PU);

    // aquisição
    doughnut("chSrc", d.acquisition.sources);
    listBars("#convSrcList", d.acquisition.convSources, t.checkout);
    listBars("#utmCamp", d.acquisition.utm.campaign);
    listBars("#utmSrc", d.acquisition.utm.source);
    listBars("#refList", d.acquisition.referrers);
    barChart("chHod", range24(), d.time.hourOfDay, CY);
    barChart("chDow", ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"], d.time.dayOfWeek, BL);

    // audiência
    listBars("#countryList", d.audience.countries, t.views, countryLabel);
    listBars("#cityList", d.audience.cities, t.views);
    listBars("#regionList", d.audience.regions, t.views);
    listBars("#langList", d.audience.langs, t.views);
    doughnut("chDev", d.audience.devices);
    doughnut("chBrowser", d.audience.browsers);
    doughnut("chOs", d.audience.os);

    // conteúdo
    renderCta(d.content.cta, t.checkout);
    listBars("#faqList", d.content.faq.map(function (f) { return ["Pergunta " + (f.q + 1), f.count]; }));
  }
  function setN(sel, n) { $(sel).textContent = fmt(n); }

  function renderSessions(list) {
    var tb = $("#sessTbl tbody");
    tb.innerHTML = "";
    $("#sessEmpty").classList.toggle("hidden", list.length > 0);
    list.forEach(function (s) {
      var tr = document.createElement("tr");
      tr.innerHTML =
        "<td>" + flag(s.country) + " " + esc(s.city || CNAME[s.country] || s.country) + "</td>" +
        "<td>" + esc(s.device) + " · " + esc(s.browser) + "</td>" +
        "<td>" + esc(s.source) + "</td>" +
        "<td>" + esc(s.sectionLabel) + "</td>" +
        "<td class='num'>" + s.scroll + "%</td>" +
        "<td class='num'>" + dur(s.secs) + "</td>" +
        "<td>" + (s.converted ? "<span class='dot-conv'>✓ checkout</span>" : "<span class='pct'>" + esc(ago(Date.now() - s.ageSec * 1000)) + "</span>") + "</td>";
      tb.appendChild(tr);
    });
  }
  function renderFeed(list) {
    var tb = $("#feedTbl tbody");
    tb.innerHTML = "";
    list.forEach(function (f) {
      var tr = document.createElement("tr");
      var det = f.x === "" || f.x == null ? "" :
        (f.ev === "sec" ? secLabel(f.x) : f.ev === "scroll" ? f.x + "%" :
         f.ev === "cta" ? "botão: " + f.x : f.ev === "faq" ? "pergunta " + (Number(f.x) + 1) : f.x);
      tr.innerHTML =
        "<td>" + new Date(f.t).toLocaleTimeString("pt-BR") + "</td>" +
        "<td><span class='tag " + f.ev + "'>" + (EVLABEL[f.ev] || f.ev) + "</span></td>" +
        "<td>" + flag(f.c) + " " + esc(f.ct || "") + "</td>" +
        "<td>" + esc((f.d || "") + (f.br ? " · " + f.br : "")) + "</td>" +
        "<td>" + esc(det) + "</td>";
      tb.appendChild(tr);
    });
  }
  var SECL = { hero: "Topo", manifesto: "Manifesto", showcase: "Protagonista", reel: "Detalhes",
    details: "Diferenciais", kit: "Kit", offer: "Oferta", social: "Depoimentos",
    trust: "Confiança", faq: "FAQ", final: "CTA final" };
  function secLabel(n) { return SECL[n] || n; }

  function renderFunnel(f) {
    var top = f[0].count || 1;
    $("#funnel").innerHTML = f.map(function (s, i) {
      var w = Math.max(2, (s.count / top) * 100);
      return "<div class='frow'><span class='fname'>" + esc(s.step) + "</span>" +
        "<div class='fbar'><span style='width:" + w + "%'></span></div>" +
        "<span class='fval'>" + fmt(s.count) + " <span class='pct'>(" + s.pctOfTop + "%)</span>" +
        (i > 0 && s.dropFromPrev > 0 ? "<span class='fdrop'>−" + s.dropFromPrev + "%</span>" : "") + "</span></div>";
    }).join("");
  }
  function renderSecList(secs) {
    var top = secs[0] && secs[0].count || 1;
    $("#secList").innerHTML = secs.map(function (s) {
      return liRow(s.label, s.count, s.pct + "% das visitas", (s.count / top) * 100);
    }).join("");
  }
  function renderCta(cta, totalCk) {
    var WL = { hero: "Botão do topo", offer: "Botão da oferta", kit: "Botão do kit",
      final: "Botão final", sticky: "Barra fixa (mobile)", nav: "Botão do menu", outro: "Outro" };
    var max = Math.max.apply(null, cta.map(function (c) { return c.count; }).concat([1]));
    $("#ctaList").innerHTML = cta.sort(function (a, b) { return b.count - a.count; }).map(function (c) {
      var pct = totalCk ? Math.round((c.count / totalCk) * 100) : 0;
      return liRow(WL[c.where] || c.where, c.count, pct + "% dos cliques", (c.count / max) * 100);
    }).join("") || "<div class='empty'>Nenhum clique ainda.</div>";
  }

  function listBars(sel, pairsArr, total, labelFn) {
    var el = $(sel);
    if (!pairsArr || !pairsArr.length) { el.innerHTML = "<div class='empty'>Sem dados ainda.</div>"; return; }
    var max = pairsArr[0][1] || 1;
    el.innerHTML = pairsArr.map(function (p) {
      var name = labelFn ? labelFn(p[0]) : p[0];
      var pct = total ? Math.round((p[1] / total) * 100) + "%" : "";
      return liRow(name, p[1], pct, (p[1] / max) * 100);
    }).join("");
  }
  function liRow(name, val, pctText, barW) {
    return "<div class='li'><span class='name'>" + esc(name) + "</span>" +
      "<span class='val'>" + fmt(val) + (pctText ? " <span class='pct'>" + esc(pctText) + "</span>" : "") + "</span>" +
      "<span class='bar'><span style='width:" + Math.max(2, barW || 0) + "%'></span></span></div>";
  }

  /* -------------------------------------------------------------- charts */
  function killChart(id) { if (charts[id]) { charts[id].destroy(); delete charts[id]; } }
  function ctx(id) { var c = $("#" + id); return c ? c.getContext("2d") : null; }

  function renderDaysChart(d) {
    var s = serieMode === "days" ? d.series.days : d.series.hours;
    killChart("chDays");
    var c = ctx("chDays"); if (!c) return;
    charts.chDays = new Chart(c, {
      data: {
        labels: s.labels,
        datasets: [
          { type: "line", label: "Visitas", data: s.views, borderColor: CY, backgroundColor: hex(CY, .1), fill: true, tension: .35, yAxisID: "y", pointRadius: 0, borderWidth: 2 },
          serieMode === "days"
            ? { type: "line", label: "Únicos", data: s.unique, borderColor: PU, tension: .35, pointRadius: 0, yAxisID: "y", borderWidth: 1.5 }
            : null,
          { type: "bar", label: "Checkout", data: s.checkout, backgroundColor: hex(GR, .55), borderColor: GR, borderWidth: 0, yAxisID: "y1", barThickness: serieMode === "days" ? 8 : 4 },
        ].filter(Boolean),
      },
      options: baseOpts({ dualAxis: true }),
    });
  }
  function barChart(id, labels, data, color) {
    color = color || CY;
    killChart(id); var c = ctx(id); if (!c) return;
    charts[id] = new Chart(c, {
      type: "bar",
      data: { labels: labels, datasets: [{ data: data, backgroundColor: hex(color, .7), borderColor: color, borderWidth: 1, borderRadius: 2 }] },
      options: baseOpts({ noLegend: true }),
    });
  }
  function doughnut(id, pairsArr) {
    killChart(id); var c = ctx(id); if (!c) return;
    if (!pairsArr || !pairsArr.length) { return; }
    charts[id] = new Chart(c, {
      type: "doughnut",
      data: {
        labels: pairsArr.map(function (p) { return p[0]; }),
        datasets: [{ data: pairsArr.map(function (p) { return p[1]; }), backgroundColor: PALETTE.map(function (x) { return hex(x, .82); }), borderWidth: 1.5, borderColor: "#0a0f18", hoverOffset: 4 }],
      },
      options: {
        responsive: true, maintainAspectRatio: false, cutout: "60%",
        plugins: { legend: { position: "right", labels: { boxWidth: 9, padding: 8, font: { size: 10 }, color: DIM } } },
      },
    });
  }
  function baseOpts(o) {
    o = o || {};
    var opt = {
      responsive: true, maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: o.noLegend ? { display: false } : { labels: { boxWidth: 10, padding: 10, font: { size: 10 }, color: DIM } },
        tooltip: { backgroundColor: "#0a0f18", borderColor: GRID, borderWidth: 1, titleColor: CY, bodyColor: "#cdd9e5", padding: 8 },
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: DIM, font: { size: 9 }, maxRotation: 0, autoSkip: true, maxTicksLimit: 12 } },
        y: { beginAtZero: true, grid: { color: GRID }, border: { display: false }, ticks: { color: DIM, precision: 0, font: { size: 9 } } },
      },
    };
    if (o.dualAxis) {
      opt.scales.y1 = { position: "right", beginAtZero: true, grid: { display: false }, border: { display: false }, ticks: { color: GR, precision: 0, font: { size: 9 } } };
    }
    return opt;
  }
  function hex(h, a) {
    var n = parseInt(h.slice(1), 16);
    return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")";
  }
  function range24() { var a = []; for (var i = 0; i < 24; i++) a.push(i + "h"); return a; }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  /* ----------------------------------------------------------------- go */
  if (KEY) load(true);
  else showLogin("");
})();
