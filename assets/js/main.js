/* ============================================================================
 *  VÉSPER — motion engine + hidratação de conteúdo (config.js)
 * ========================================================================== */
(function () {
  "use strict";

  const { CHECKOUT, BRAND, OFFER, PRICING, COPY, TESTIMONIALS, IMAGES } = window.LP;
  const _p = new URLSearchParams(location.search);
  let _stored = null;
  try { _stored = localStorage.getItem("vesper.motion"); } catch (e) {}
  const SYS_REDUCE = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // liga o "modo vivo" se: ?fx / ?motion=full, ou escolha salva "on",
  // ou o sistema não pede movimento reduzido (e o usuário não desligou)
  const FORCE_FX =
    _p.has("fx") || _p.get("motion") === "full" || _stored === "on";
  const RM = _stored === "off" || (!FORCE_FX && SYS_REDUCE);
  const FINE = window.matchMedia("(hover:hover) and (pointer:fine)").matches;
  if (!RM) document.documentElement.classList.add("fx");

  function wireFxToggle() {
    const btn = document.querySelector("[data-fx-toggle]");
    if (!btn) return;
    btn.setAttribute("aria-pressed", String(!RM));
    btn.classList.toggle("is-on", !RM);
    btn.addEventListener("click", () => {
      try { localStorage.setItem("vesper.motion", RM ? "on" : "off"); } catch (e) {}
      location.reload();
    });
  }
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const dig = (o, p) => p.split(".").reduce((x, k) => (x == null ? x : x[k]), o);
  const esc = (s) =>
    String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* ---------------------------------------------------------------- CHECKOUT */
  function wireCheckout() {
    const url = CHECKOUT.url;
    const ph = /INSERIR/i.test(url);
    $$("[data-cta]").forEach((el) => {
      if (el.tagName === "A") {
        el.href = url;
        if (CHECKOUT.newTab) { el.target = "_blank"; el.rel = "noopener"; }
      }
      el.addEventListener("click", (e) => {
        if (ph) {
          e.preventDefault();
          console.warn("[VÉSPER] CHECKOUT.url ainda é placeholder — configure em assets/js/config.js");
          toast("Configure o link do checkout em config.js");
        }
      });
    });
  }

  let toastEl;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.style.cssText =
        "position:fixed;left:50%;bottom:2rem;transform:translateX(-50%);z-index:999;" +
        "background:#4a1220;color:#f3ecdd;padding:.8rem 1.2rem;border:1px solid #caa24b;" +
        "border-radius:4px;font:500 .9rem/1 Hanken Grotesk,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.5);transition:opacity .3s";
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.style.opacity = "1";
    clearTimeout(toast._t);
    toast._t = setTimeout(() => (toastEl.style.opacity = "0"), 2600);
  }

  /* ------------------------------------------------------------ LOGO / MARCA */
  function logoSrc(v) {
    v = (v || "").trim().replace(/^\/+/, "");
    if (!v) return "";
    if (/^https?:\/\//i.test(v)) return v;
    if (/^assets\//i.test(v)) return v;
    if (/^img\//i.test(v)) return "assets/" + v;
    return "assets/img/" + v;
  }
  function applyBrand() {
    $$("[data-brand-name]").forEach((el) => (el.textContent = BRAND.name));
    $$("[data-brand-year]").forEach((el) => (el.textContent = BRAND.year));

    const src = logoSrc(BRAND.logo);
    if (!src) return; // sem logo -> mantém o texto

    const alt = esc(BRAND.name || "logo");
    const inv = BRAND.logoInvertNoRodape;

    swapLogo($(".head__brand"), src, alt, "brand-logo--head",
             BRAND.logoAlturaHeader, BRAND.logoLarguraHeader, false);
    swapLogo($(".foot__brand"), src, alt, "brand-logo--foot",
             BRAND.logoAlturaFooter, BRAND.logoLarguraFooter, inv);
  }

  // troca o conteúdo por <img>; se a imagem falhar (arquivo não existe / nome
  // errado), volta pro texto original automaticamente.
  function swapLogo(host, src, alt, cls, h, w, invert) {
    if (!host) return;
    h = Number(h) || 0;
    w = Number(w) || 0;
    if (!h && !w) h = 40; // nada definido -> altura padrão

    const fallback = host.innerHTML;
    const img = new Image();
    img.className = "brand-logo " + cls + (invert ? " brand-logo--invert" : "");
    img.alt = alt;
    if (h) img.style.setProperty("--logo-h", h + "px");
    if (w) img.style.setProperty("--logo-w", w + "px");
    img.addEventListener("error", () => { host.innerHTML = fallback; });
    img.src = src;
    host.textContent = "";
    host.appendChild(img);
  }

  /* ------------------------------------------------------------------- COPY */
  function hydrate() {
    applyBrand();

    $$("[data-copy]").forEach((el) => {
      const v = dig(COPY, el.dataset.copy);
      if (typeof v === "string") el.textContent = v;
    });

    const bl = $("[data-badges]");
    if (bl)
      bl.innerHTML = (COPY.hero.badges || [])
        .map((b) => `<li><span class="ic">${ICONS[b.icon] || ""}</span>${esc(b.text)}</li>`)
        .join("");

    const dl = $("[data-details]");
    if (dl)
      dl.innerHTML = (COPY.details.items || [])
        .map(
          (it, i) =>
            `<li><span class="ic">${ICONS[DETAIL_ICONS[i % DETAIL_ICONS.length]]}</span>` +
            `<b>${esc(it.k)}</b><span>${esc(it.v)}</span></li>`
        )
        .join("");

    $$("[data-price-from]").forEach((e) => (e.textContent = PRICING.from));
    $$("[data-price-to]").forEach((e) => (e.textContent = PRICING.to));
    $$("[data-price-inst]").forEach(
      (e) => (e.textContent = [PRICING.installments, PRICING.pixNote].filter(Boolean).join(" · "))
    );

    $$("[data-copy-list]").forEach((ul) => {
      const arr = dig(COPY, ul.dataset.copyList) || [];
      ul.innerHTML = arr.map((it) => `<li><b>${esc(it.k)}</b><span>${esc(it.v)}</span></li>`).join("");
    });
    $$("[data-copy-lines]").forEach((ul) => {
      const arr = dig(COPY, ul.dataset.copyLines) || [];
      ul.innerHTML = arr.map((t) => `<li>${esc(t)}</li>`).join("");
    });
    $$("[data-links]").forEach((ul) => {
      const arr = dig(COPY, ul.dataset.links) || [];
      ul.innerHTML = arr.map((l) => `<li><a href="${esc(l.href)}">${esc(l.label)}</a></li>`).join("");
    });

    const tl = $("[data-testimonials]");
    if (tl)
      tl.innerHTML = TESTIMONIALS.map(
        (t) =>
          `<li><blockquote>${esc(t.quote)}</blockquote>` +
          `<cite>${esc(t.name)} <span>· ${esc(t.place)}</span></cite></li>`
      ).join("");

    buildFaq();
    splitManifesto();
  }

  const ICONS = {
    leaf: '<svg viewBox="0 0 24 24"><path d="M4 20C4 11 11 4 20 4c0 9-7 16-16 16Zm3-3c6-1 9-4 10-9" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
    tree: '<svg viewBox="0 0 24 24"><path d="M12 3 6 12h3l-4 6h6v3h2v-3h6l-4-6h3z" fill="currentColor"/></svg>',
    shield: '<svg viewBox="0 0 24 24"><path d="M12 2 4 5v6c0 5 3.4 9 8 11 4.6-2 8-6 8-11V5z" fill="currentColor"/></svg>',
    tools: '<svg viewBox="0 0 24 24"><path d="M9.5 4.5a4 4 0 0 1 5.3 5.3l6 6-2.2 2.2-6-6A4 4 0 0 1 4 8l2.5 2.5 2-2L6 6z" fill="currentColor"/></svg>',
    star: '<svg viewBox="0 0 24 24"><path d="m12 3 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19l1-5.8L3.5 9.2l5.9-.9z" fill="currentColor"/></svg>',
  };
  const DETAIL_ICONS = ["leaf", "star", "shield", "tools"];

  function fillArt() {
    $$("[data-art]").forEach((el) => {
      const name = el.dataset.art;
      const fn = window.SVG && window.SVG[name];
      if (fn && !el.firstChild) el.innerHTML = fn();
    });
  }

  function splitManifesto() {
    const el = $("[data-split]");
    if (!el) return;
    el.innerHTML = (COPY.manifesto || "").split(/\s+/).map((w) => `<span class="w">${esc(w)}</span>`).join(" ");
  }
  function buildFaq() {
    const host = $("[data-faq]");
    if (!host) return;
    host.innerHTML = COPY.faq.items
      .map((it, i) => {
        const id = `faq-${i}`;
        return (
          `<div class="faq__item">` +
          `<button class="faq__q" aria-expanded="false" aria-controls="${id}">` +
          `<span>${esc(it.q)}</span><span class="ic" aria-hidden="true"></span></button>` +
          `<div class="faq__a" id="${id}" role="region"><div><p>${esc(it.a)}</p></div></div></div>`
        );
      })
      .join("");
    $$(".faq__q", host).forEach((btn) =>
      btn.addEventListener("click", () =>
        btn.setAttribute("aria-expanded", String(btn.getAttribute("aria-expanded") !== "true"))
      )
    );
  }

  /* ------------------------------------------------------------------ MEDIA */
  function fillMedia() {
    $$("[data-media]").forEach((slot) => {
      const key = slot.dataset.media;
      const src = IMAGES[key];
      if (src) {
        const img = new Image();
        img.alt = "";
        img.decoding = "async";
        img.src = src;
        slot.appendChild(img);
      } else if (window.SVG && window.SVG[key]) {
        slot.innerHTML = window.SVG[key]();
      }
    });
  }

  /* --------------------------------------------------------------- COUNTDOWN */
  function countdown() {
    const box = $("[data-countdown]");
    if (!box || !OFFER.deadline) return;
    const end = new Date(OFFER.deadline).getTime();
    if (isNaN(end)) return;
    box.hidden = false;
    const units = [["d", 864e5], ["h", 36e5], ["min", 6e4]];
    const tick = () => {
      let diff = end - Date.now();
      if (diff <= 0) { box.innerHTML = `<span>oferta encerrada</span>`; clearInterval(tick._i); return; }
      box.innerHTML = units
        .map(([label, ms]) => {
          const n = Math.floor(diff / ms); diff -= n * ms;
          return `<div><b>${String(n).padStart(2, "0")}</b><span>${label}</span></div>`;
        })
        .join("");
    };
    tick();
    tick._i = setInterval(tick, 30000);
  }

  /* ------------------------------------------------------------- HERO INTRO */
  function heroIntro() {
    const hero = $("[data-hero]");
    if (!hero) return;
    $$("[data-depth]").forEach((el) => el.style.setProperty("--dz", el.dataset.depth));
    if (RM) { hero.classList.add("hero-in", "hero-live"); return; }
    requestAnimationFrame(() => requestAnimationFrame(() => hero.classList.add("hero-in")));
    setTimeout(() => hero.classList.add("hero-live"), 3600);
  }

  /* ------------------------------------------------------------- REVEALS */
  function reveals() {
    const els = $$("[data-reveal]");
    if (RM) {
      els.forEach((e) => e.classList.add("is-visible"));
      $$(".manifesto__text .w").forEach((w) => w.classList.add("on"));
      return;
    }
    const io = new IntersectionObserver(
      (ents) => {
        ents.forEach((en) => {
          if (!en.isIntersecting) return;
          en.target.classList.add("is-visible");
          if (en.target.matches('[data-reveal="words"]')) runWords(en.target);
          io.unobserve(en.target);
        });
      },
      { threshold: 0.18, rootMargin: "0px 0px -8% 0px" }
    );
    els.forEach((e) => io.observe(e));
  }
  function runWords(sec) {
    $$(".w", sec).forEach((w, i) => setTimeout(() => w.classList.add("on"), i * 52));
  }

  /* ----------------------------------------------------- SCROLL / PARALLAX */
  function scrollFx() {
    const root = document.documentElement;
    const head = $("[data-head]");
    const hero = $("[data-hero]");
    const parx = $$("[data-parallax]");
    const reel = $("[data-reel]");
    const reelLayers = reel ? $$("[data-reel-layer]", reel) : [];
    const reelBar = $("[data-reel-progress]");
    const stickyCta = $("[data-sticky-cta]");
    const finalSec = $(".final");
    let vh = innerHeight, docH = document.body.scrollHeight;

    const measure = () => { vh = innerHeight; docH = document.body.scrollHeight; };
    addEventListener("resize", measure, { passive: true });
    addEventListener("load", measure);

    let ticking = false;
    function update() {
      ticking = false;
      const y = scrollY;
      root.style.setProperty("--scroll", clamp(y / (docH - vh || 1), 0, 1).toFixed(4));
      if (head) head.toggleAttribute("data-stuck", y > 40);

      if (!RM) {
        for (const el of parx) {
          const r = el.getBoundingClientRect();
          const mid = r.top + r.height / 2 - vh / 2;
          const sp = parseFloat(el.dataset.speed || "20") / 100;
          el.style.setProperty("--py", (-mid * sp).toFixed(1) + "px");
        }
        if (reel) {
          const r = reel.getBoundingClientRect();
          // p chega a 1 aos ~82% da rolagem: os últimos ~18% seguram a composição
          // final na tela antes da seção sair.
          const p = clamp(-r.top / ((r.height - vh) * 0.82 || 1), 0, 1);
          for (const l of reelLayers) {
            const sp = parseFloat(l.dataset.reelSpeed || "0");
            // (p - 1): cada camada entra deslocada e ASSENTA na posição do CSS
            // (offset 0) no fim — nada continua saindo pra fora da tela.
            l.style.transform = `translate3d(${((p - 1) * sp).toFixed(1)}px,0,0)`;
          }
          if (reelBar) reelBar.style.width = (p * 100).toFixed(1) + "%";
        }
      }

      if (stickyCta) {
        const heroOut = hero ? hero.getBoundingClientRect().bottom < 0 : y > vh;
        const nearFinal = finalSec ? finalSec.getBoundingClientRect().top < vh * 0.9 : false;
        const show = heroOut && !nearFinal;
        if (show) stickyCta.hidden = false;
        stickyCta.toggleAttribute("data-show", show);
      }
    }
    const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    addEventListener("scroll", req, { passive: true });
    update();
  }

  /* ------------------------------------------------------- MOUSE PARALLAX */
  function mouseFx() {
    if (RM || !FINE) return;
    let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
    addEventListener("pointermove", (e) => {
      tx = (e.clientX / innerWidth) * 2 - 1;
      ty = (e.clientY / innerHeight) * 2 - 1;
      if (!raf) raf = requestAnimationFrame(loop);
    }, { passive: true });
    function loop() {
      cx += (tx - cx) * 0.07; cy += (ty - cy) * 0.07;
      const r = document.documentElement.style;
      r.setProperty("--mx", cx.toFixed(4));
      r.setProperty("--my", cy.toFixed(4));
      raf = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.001 ? requestAnimationFrame(loop) : 0;
    }

    // tilt em imagens marcadas
    $$("[data-tilt]").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        el.style.setProperty("--ry", (px * 10).toFixed(2) + "deg");
        el.style.setProperty("--rx", (-py * 10).toFixed(2) + "deg");
      });
      el.addEventListener("pointerleave", () => {
        el.style.setProperty("--ry", "0deg");
        el.style.setProperty("--rx", "0deg");
      });
    });
  }

  /* -------------------------------------------------------- PARTICLES */
  function particles() {
    const cv = $("#particles");
    if (!cv || RM) return;
    const ctx = cv.getContext("2d");
    let w, h, dpr, dust, embers, running = true;

    function size() {
      dpr = Math.min(devicePixelRatio || 1, 2);
      w = cv.width = innerWidth * dpr;
      h = cv.height = innerHeight * dpr;
      cv.style.width = innerWidth + "px";
      cv.style.height = innerHeight + "px";
      const base = (innerWidth * innerHeight) / 46000;
      dust = Array.from({ length: clamp(Math.round(base), 18, 52) }, mk);
      embers = [];
    }
    function mk() {
      const depth = Math.random();
      return {
        x: Math.random() * w,
        y: Math.random() * h,
        r: (0.7 + depth * 1.6) * dpr,
        vy: (0.06 + depth * 0.28) * dpr,
        vx: (Math.random() - 0.5) * 0.22 * dpr,
        a: 0.05 + depth * 0.14,
        ph: Math.random() * Math.PI * 2,
      };
    }
    function step(arr, t) {
      for (const p of arr) {
        p.y -= p.vy;
        p.x += p.vx + Math.sin(t / 1800 + p.ph) * 0.14 * dpr;
        if (p.y < -20) { p.y = h + 20; p.x = Math.random() * w; }
        if (p.x < -20) p.x = w + 20; else if (p.x > w + 20) p.x = -20;
        const tw = 0.55 + 0.45 * Math.sin(t / 900 + p.ph);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, 6.283);
        ctx.fillStyle = `rgba(169,129,47,${(p.a * tw).toFixed(3)})`;
        ctx.fill();
      }
    }
    function frame(t) {
      if (!running) return;
      ctx.clearRect(0, 0, w, h);
      step(dust, t);
      requestAnimationFrame(frame);
    }
    size();
    addEventListener("resize", debounce(size, 200), { passive: true });
    document.addEventListener("visibilitychange", () => {
      running = !document.hidden;
      if (running) requestAnimationFrame(frame);
    });
    requestAnimationFrame(frame);
  }
  function debounce(fn, ms) {
    let t;
    return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
  }

  /* ------------------------------------------------------------- BOOT */
  hydrate();
  fillArt();
  fillMedia();
  wireCheckout();
  wireFxToggle();
  countdown();
  heroIntro();
  reveals();
  scrollFx();
  mouseFx();
  particles();
})();
