/* ============================================================================
 *  VÉSPER — biblioteca de ARTE VETORIAL
 *  Identidade: creme quente + dourado em filigrana + bordô + verde pinheiro.
 *  Elementos realistas (ornamentos, guirlanda, laço, laurel, molduras).
 *  Fotos reais entram por config.js → IMAGES; o resto é SVG.
 * ========================================================================== */
(function () {
  "use strict";
  const F = (n) => (Math.round(n * 100) / 100);
  const rng = (s) => { let x = s || 7; return () => ((x = (x * 9301 + 49297) % 233280) / 233280); };

  let UID = 0;
  function svg(vb, defs, body, par) {
    const u = "_" + ++UID;
    const out = (defs + body).replace(
      /(id="|url\(#|href="#)([a-zA-Z][\w-]*)/g,
      (_, p, id) => p + id + u
    );
    return `<svg class="svg-art" viewBox="0 0 ${vb}" preserveAspectRatio="${par || "xMidYMid meet"}" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true">${out}</svg>`;
  }

  /* paletas de gradiente reaproveitadas -------------------------------- */
  const G = {
    gold: `<linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#e9d29b"/><stop offset=".45" stop-color="#b8933f"/>
      <stop offset=".7" stop-color="#8a6a2b"/><stop offset="1" stop-color="#d8bd7d"/></linearGradient>`,
    goldSoft: `<linearGradient id="goldSoft" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#d8bd7d"/><stop offset="1" stop-color="#8a6a2b"/></linearGradient>`,
    pine: `<linearGradient id="pine" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#316b45"/><stop offset=".55" stop-color="#224e33"/>
      <stop offset="1" stop-color="#14331f"/></linearGradient>`,
  };

  /* ---- ornamento realista (bola de vidro) ---------------------------- */
  const TONES = {
    gold:   ["#f4e3b4", "#caa24b", "#7c5c24", "#3c2c10"],
    bordo:  ["#c86b78", "#8f2233", "#571521", "#2a0a10"],
    green:  ["#5c9a76", "#2b6045", "#143a26", "#08180f"],
    pearl:  ["#ffffff", "#e6ddc8", "#b7ad92", "#6e664f"],
    red:    ["#e08a72", "#b0392e", "#6e1c16", "#340c08"],
  };
  function ornament(cx, cy, r, tone, hang) {
    const t = TONES[tone] || TONES.gold;
    const id = "o" + UID + "_" + F(cx) + "_" + F(cy);
    return (
      `<g>
        ${hang != null ? `<path d="M ${cx} ${hang} C ${cx + r * .4} ${(hang + cy) / 2}, ${cx - r * .3} ${cy - r * 1.6}, ${cx} ${cy - r * 1.15}" fill="none" stroke="#9a7a3b" stroke-width="${F(r * .07)}"/>` : ""}
        <radialGradient id="${id}" cx="38%" cy="32%" r="72%">
          <stop offset="0" stop-color="${t[0]}"/><stop offset=".35" stop-color="${t[1]}"/>
          <stop offset=".82" stop-color="${t[2]}"/><stop offset="1" stop-color="${t[3]}"/>
        </radialGradient>
        <ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${F(r * 1.03)}" fill="url(#${id})"/>
        <path d="M ${F(cx - r * .55)} ${F(cy - r * .35)} Q ${F(cx - r * .1)} ${F(cy - r * .82)} ${F(cx + r * .42)} ${F(cy - r * .5)} Q ${F(cx - r * .05)} ${F(cy - r * .45)} ${F(cx - r * .55)} ${F(cy - r * .35)} Z" fill="#fff" opacity=".5"/>
        <ellipse cx="${F(cx - r * .34)}" cy="${F(cy - r * .38)}" rx="${F(r * .12)}" ry="${F(r * .08)}" fill="#fff" opacity=".9"/>
        <path d="M ${F(cx - r * .8)} ${F(cy + r * .55)} Q ${cx} ${F(cy + r * .95)} ${F(cx + r * .8)} ${F(cy + r * .55)}" fill="none" stroke="${t[0]}" stroke-width="${F(r * .1)}" opacity=".4"/>
        <rect x="${F(cx - r * .17)}" y="${F(cy - r * 1.18)}" width="${F(r * .34)}" height="${F(r * .3)}" rx="${F(r * .05)}" fill="url(#goldSoft)"/>
        <path d="M ${F(cx - r * .1)} ${F(cy - r * 1.16)} a ${F(r * .1)} ${F(r * .1)} 0 1 1 ${F(r * .2)} 0" fill="none" stroke="url(#goldSoft)" stroke-width="${F(r * .08)}"/>
      </g>`
    );
  }

  /* ---- laço de fita aramada dourada -------------------------------- */
  function bow(cx, cy, s) {
    const loop = (dir) =>
      `<path d="M ${cx} ${cy} C ${cx + dir * s * .2} ${cy - s * .9}, ${cx + dir * s * 1.15} ${cy - s * .8}, ${cx + dir * s * 1.1} ${cy - s * .1}
        C ${cx + dir * s * 1.05} ${cy + s * .5}, ${cx + dir * s * .35} ${cy + s * .28}, ${cx} ${cy} Z" fill="url(#gold)" stroke="#7c5c24" stroke-width="${F(s * .03)}"/>`;
    return (
      `<g>
        <path d="M ${cx - s * .25} ${cy} q ${-s * .5} ${s * 1.4} ${-s * 1.15} ${s * 1.8} l ${s * .35} ${s * .12} q ${s * .35} ${-s * .9} ${s * .95} ${-s * 1.5} Z" fill="url(#goldSoft)"/>
        <path d="M ${cx + s * .25} ${cy} q ${s * .5} ${s * 1.4} ${s * 1.15} ${s * 1.8} l ${-s * .35} ${s * .12} q ${-s * .35} ${-s * .9} ${-s * .95} ${-s * 1.5} Z" fill="url(#goldSoft)"/>
        ${loop(-1)}${loop(1)}
        <ellipse cx="${cx}" cy="${cy}" rx="${F(s * .28)}" ry="${F(s * .34)}" fill="url(#goldSoft)" stroke="#7c5c24" stroke-width="${F(s * .03)}"/>
      </g>`
    );
  }

  /* ---- galho de louro dourado (line-art elegante) ------------------ */
  function laurel(vb, seed) {
    const [W, H] = vb.split(" ").map(Number);
    const r = rng(seed || 3);
    const x0 = W * .08, y0 = H * .92, x1 = W * .92, y1 = H * .12;
    let leaves = "";
    const N = 13;
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1);
      const px = x0 + (x1 - x0) * t + Math.sin(t * 3) * W * .04;
      const py = y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * H * .06;
      const ang = Math.atan2(y1 - y0, x1 - x0);
      const len = (H * .16) * (1 - t * .55);
      for (const d of [-1, 1]) {
        const a = ang + d * (0.7 + r() * .2) + Math.PI;
        const ex = px + Math.cos(a) * len, ey = py + Math.sin(a) * len;
        const nx = Math.cos(a + Math.PI / 2), ny = Math.sin(a + Math.PI / 2), lw = len * .32;
        leaves += `<path d="M ${F(px)} ${F(py)} Q ${F((px + ex) / 2 + nx * lw)} ${F((py + ey) / 2 + ny * lw)} ${F(ex)} ${F(ey)} Q ${F((px + ex) / 2 - nx * lw)} ${F((py + ey) / 2 - ny * lw)} ${F(px)} ${F(py)} Z" fill="url(#goldSoft)" opacity="${F(.65 + r() * .3)}"/>`;
      }
      if (i % 3 === 0) leaves += `<circle cx="${F(px + 4)}" cy="${F(py + 4)}" r="${F(H * .012)}" fill="#8f2233"/>`;
    }
    return svg(vb, `<defs>${G.gold}${G.goldSoft}</defs>`,
      `<path d="M ${x0} ${y0} C ${W * .4} ${H * .75}, ${W * .6} ${H * .4}, ${x1} ${y1}" fill="none" stroke="url(#gold)" stroke-width="${F(W * .012)}" stroke-linecap="round"/>${leaves}`);
  }

  /* ---- moldura de canto ornamentada ------------------------------- */
  function corner(size) {
    const s = size;
    return svg(`${s} ${s}`, `<defs>${G.gold}</defs>`,
      `<g fill="none" stroke="url(#gold)" stroke-width="${F(s * .022)}" stroke-linecap="round">
        <path d="M ${s * .12} ${s * .95} L ${s * .12} ${s * .28} Q ${s * .12} ${s * .12} ${s * .28} ${s * .12} L ${s * .95} ${s * .12}"/>
        <path d="M ${s * .2} ${s * .95} L ${s * .2} ${s * .34} Q ${s * .2} ${s * .2} ${s * .34} ${s * .2} L ${s * .95} ${s * .2}"/>
        <path d="M ${s * .12} ${s * .28} q ${-s * .1} ${-s * .12} ${-s * .02} ${-s * .22} q ${s * .1} ${s * .02} ${s * .14} ${s * .14}" stroke-width="${F(s * .016)}"/>
        <path d="M ${s * .28} ${s * .12} q ${-s * .12} ${-s * .1} ${-s * .22} ${-s * .02} q ${s * .02} ${s * .1} ${s * .14} ${s * .14}" stroke-width="${F(s * .016)}"/>
        <circle cx="${s * .12}" cy="${s * .12}" r="${s * .03}" fill="url(#gold)" stroke="none"/>
      </g>`, "xMidYMid meet");
  }

  /* ---- floreio / divisória de filigrana --------------------------- */
  function flourish(vb) {
    const [W, H] = vb.split(" ").map(Number), cy = H / 2;
    const wing = (dir) =>
      `<path d="M ${W / 2} ${cy} C ${W / 2 + dir * W * .12} ${cy - H * .34}, ${W / 2 + dir * W * .3} ${cy + H * .3}, ${W / 2 + dir * W * .42} ${cy}
        C ${W / 2 + dir * W * .48} ${cy - H * .22}, ${W / 2 + dir * W * .3} ${cy - H * .34}, ${W / 2 + dir * W * .2} ${cy}"
        fill="none" stroke="url(#gold)" stroke-width="${F(H * .05)}" stroke-linecap="round"/>
       <path d="M ${W / 2 + dir * W * .42} ${cy} q ${dir * W * .1} 0 ${dir * W * .12} ${-H * .18}" fill="none" stroke="url(#gold)" stroke-width="${F(H * .035)}" stroke-linecap="round"/>`;
    return svg(vb, `<defs>${G.gold}</defs>`,
      `${wing(-1)}${wing(1)}
       <path d="M ${W / 2 - H * .5} ${cy} L ${W / 2 + H * .5} ${cy}" stroke="url(#gold)" stroke-width="${F(H * .05)}" stroke-linecap="round"/>
       <path d="M ${W / 2} ${cy - H * .32} L ${W / 2} ${cy + H * .32}" stroke="url(#gold)" stroke-width="${F(H * .05)}" stroke-linecap="round"/>
       <circle cx="${W / 2}" cy="${cy}" r="${F(H * .11)}" fill="none" stroke="url(#gold)" stroke-width="${F(H * .045)}"/>`);
  }

  /* ---- estrela cintilante (4 pontas) ----------------------------- */
  function sparkle(size) {
    const s = size, c = s / 2;
    const p = (l, w) => `${c} ${c - l} L ${c + w} ${c - w} L ${c + l} ${c} L ${c + w} ${c + w} L ${c} ${c + l} L ${c - w} ${c + w} L ${c - l} ${c} L ${c - w} ${c - w} Z`;
    return svg(`${s} ${s}`, `<defs>${G.gold}</defs>`,
      `<path d="M ${p(s * .5, s * .08)}" fill="url(#gold)"/>
       <path d="M ${p(s * .28, s * .04)}" fill="#fff5df"/>`);
  }

  /* ---- estrela de ponteira (fio dourado) ------------------------ */
  function topper(size) {
    const s = size, c = s / 2, R = s * .42, r = s * .17;
    let pts = "";
    for (let i = 0; i < 10; i++) {
      const a = (Math.PI / 5) * i - Math.PI / 2;
      const rr = i % 2 ? r : R;
      pts += `${F(c + Math.cos(a) * rr)},${F(c + Math.sin(a) * rr)} `;
    }
    return svg(`${s} ${s}`, `<defs>${G.gold}${G.goldSoft}</defs>`,
      `<polygon points="${pts.trim()}" fill="none" stroke="url(#gold)" stroke-width="${F(s * .05)}" stroke-linejoin="round"/>
       <polygon points="${pts.trim()}" fill="url(#gold)" opacity=".22"/>
       <path d="M ${c} ${c + R * .5} q ${s * .12} ${s * .12} 0 ${s * .22} q ${-s * .12} ${s * .1} 0 ${s * .2}" fill="none" stroke="url(#goldSoft)" stroke-width="${F(s * .035)}"/>`);
  }

  /* ---- pinha ---------------------------------------------------- */
  function cone(cx, cy, s) {
    let g = `<ellipse cx="${cx}" cy="${cy}" rx="${F(s * .6)}" ry="${s}" fill="#6b4a2a"/>`;
    for (let row = 0; row < 6; row++) {
      const ry = cy - s + (row + .5) * (s * 2 / 6);
      const rw = s * .6 * (1 - Math.abs(row - 2.5) / 4);
      for (const dx of [-.5, .5]) {
        g += `<path d="M ${F(cx + dx * rw)} ${F(ry)} l ${F(-dx * rw * .5)} ${F(s * .22)} l ${F(dx * rw)} 0 Z" fill="#8a5f38"/>`;
      }
    }
    return g;
  }

  /* ---- fronde de pinheiro (folhagem realista) ------------------ */
  function frond(x, y, len, ang, curve, w, fill) {
    const ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len;
    const mx = x + Math.cos(ang) * len * .5, my = y + Math.sin(ang) * len * .5;
    const px = Math.cos(ang + Math.PI / 2), py = Math.sin(ang + Math.PI / 2);
    return `<path d="M ${F(x)} ${F(y)} Q ${F(mx + px * w + Math.cos(ang) * curve)} ${F(my + py * w + Math.sin(ang) * curve)} ${F(ex)} ${F(ey)} Q ${F(mx - px * w + Math.cos(ang) * curve)} ${F(my - py * w + Math.sin(ang) * curve)} ${F(x)} ${F(y)} Z" fill="${fill}"/>`;
  }

  /* ---- árvore de pinheiro artificial realista ----------------- */
  function pineTree(vb, opts) {
    opts = opts || {};
    const [W, H] = vb.split(" ").map(Number);
    const r = rng(opts.seed || 11);
    const cx = W / 2;
    const topY = H * .06, botY = H * .9;
    const maxHalf = W * (opts.wide ? .46 : .4);
    const sil = (t) => Math.pow(t, .82) * (1 - t * .12) + .04;   // silhueta cônica cheia
    const greens = ["#173a24", "#1f4a30", "#2b613f", "#3c7a52"]; // fundo→frente
    let layers = ["", "", "", ""];
    const rows = 26;
    for (let i = 0; i < rows; i++) {
      const t = i / (rows - 1);
      const y = topY + (botY - topY) * t;
      const half = maxHalf * sil(t);
      const count = Math.max(3, Math.round(half / (W * .022)));
      for (let k = 0; k < count; k++) {
        const s = (k / (count - 1 || 1)) * 2 - 1;            // -1..1 posição no galho
        const bx = cx + s * half * .28 + (r() - .5) * W * .02;
        const by = y + (r() - .5) * H * .015;
        const out = Math.abs(s);
        const ang = Math.PI / 2 + s * (0.55 + out * .5) + (r() - .5) * .25;
        const len = half * (0.55 + r() * .6) * (1 - out * .2) + H * .01;
        const li = Math.min(3, Math.floor(r() * 4));
        layers[li] += frond(bx, by, len, ang, len * (.12 + t * .22), len * (.09 + r() * .06), greens[li]);
      }
    }
    // tronco
    const trunk = `<rect x="${F(cx - W * .012)}" y="${F(botY - H * .04)}" width="${F(W * .024)}" height="${F(H * .12)}" fill="#3b2c1a"/>`;
    // pé de ferro (base cruzada)
    const foot = botY + H * .08, legW = W * .16;
    const base = `<g stroke="#111" stroke-width="${F(W * .012)}" stroke-linecap="round" fill="none">
      <path d="M ${cx} ${F(botY + H * .02)} L ${F(cx - legW)} ${F(foot)}"/>
      <path d="M ${cx} ${F(botY + H * .02)} L ${F(cx + legW)} ${F(foot)}"/>
      <path d="M ${cx} ${F(botY + H * .02)} L ${F(cx - legW * .3)} ${F(foot + H * .012)}"/>
      <path d="M ${cx} ${F(botY + H * .02)} L ${F(cx + legW * .3)} ${F(foot + H * .012)}"/>
      <ellipse cx="${cx}" cy="${F(botY + H * .02)}" rx="${F(W * .03)}" ry="${F(W * .012)}" fill="#111"/>
    </g>`;
    const glow = opts.glow
      ? `<radialGradient id="tg" cx="50%" cy="42%" r="60%"><stop offset="0" stop-color="#ffe6b0" stop-opacity=".5"/><stop offset="55%" stop-color="#e8a24e" stop-opacity=".12"/><stop offset="100%" stop-color="#e8a24e" stop-opacity="0"/></radialGradient><ellipse cx="${cx}" cy="${F(H * .44)}" rx="${F(W * .7)}" ry="${F(H * .6)}" fill="url(#tg)"/>`
      : "";
    let lights = "";
    if (opts.lights) {
      for (let i = 0; i < 40; i++) {
        const t = .1 + r() * .82, y = topY + (botY - topY) * t;
        const x = cx + (r() - .5) * maxHalf * sil(t) * 1.7;
        lights += `<g class="art-tw" style="animation-delay:${F(r() * 3)}s"><circle cx="${F(x)}" cy="${F(y)}" r="${F(W * .012)}" fill="#ffdf9e"/><circle cx="${F(x)}" cy="${F(y)}" r="${F(W * .03)}" fill="#ffdf9e" opacity=".4"/></g>`;
      }
    }
    return svg(vb, `<defs>${G.gold}${G.goldSoft}</defs>`,
      glow + trunk + base + layers.join("") + lights,
      opts.par || "xMidYMid meet");
  }

  /* ---- guirlanda realista ------------------------------------- */
  function wreath(vb) {
    const [W, H] = vb.split(" ").map(Number);
    const r = rng(21);
    const cx = W / 2, cy = H * .54, R = Math.min(W, H) * .32;
    let fr = "";
    const greens = ["#14331f", "#1c4a2f", "#2b613f", "#357049"];
    for (let i = 0; i < 150; i++) {
      const a = (i / 150) * Math.PI * 2;
      const rad = R + (r() - .5) * R * .1;
      const x = cx + Math.cos(a) * rad, y = cy + Math.sin(a) * rad;
      const outward = a; // aponta para fora do centro
      const len = R * (.4 + r() * .3);
      fr += frond(x, y, len, outward + (r() - .5) * .6, len * .16, len * .16, greens[i % 4]);
      fr += frond(x, y, len * .78, outward + Math.PI + (r() - .5) * .6, len * .14, len * .13, greens[(i + 2) % 4]);
      fr += frond(x, y, len * .5, outward + Math.PI / 2 * (r() > .5 ? 1 : -1), len * .1, len * .1, greens[(i + 1) % 4]);
    }
    let dec = "";
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i - 2) * .9;
      dec += ornament(cx + Math.cos(a) * R, cy + Math.sin(a) * R, R * .13, ["gold", "bordo", "gold", "green", "gold"][i]);
    }
    dec += cone(cx - R * .8, cy + R * .3, R * .1) + cone(cx + R * .7, cy - R * .4, R * .09);
    return svg(vb, `<defs>${G.gold}${G.goldSoft}</defs>`,
      fr + dec + bow(cx, cy - R * 1.05, R * .34), "xMidYMid meet");
  }

  /* ---- pilha de presentes ------------------------------------- */
  function gifts(vb) {
    const [W, H] = vb.split(" ").map(Number);
    const box = (x, y, w, h, top, wrap, rib) =>
      `<g>
        <polygon points="${x},${y} ${x + w},${y} ${x + w - top},${y - top * .7} ${x - top},${y - top * .7}" fill="${wrap}" opacity=".82"/>
        <polygon points="${x + w},${y} ${x + w},${y + h} ${x + w - top},${y + h - top * .7} ${x + w - top},${y - top * .7}" fill="${wrap}" opacity=".6"/>
        <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${wrap}"/>
        <rect x="${x + w * .42}" y="${y}" width="${w * .16}" height="${h}" fill="${rib}"/>
        <polygon points="${x - top},${y - top * .7} ${x + w - top},${y - top * .7} ${x + w},${y} ${x},${y}" fill="none"/>
        <line x1="${x - top + (w) * .42 + top * .5}" y1="${y - top * .7}" x2="${x + w * .42}" y2="${y}" stroke="${rib}" stroke-width="${w * .06}"/>
      </g>`;
    return svg(vb, `<defs>${G.gold}${G.goldSoft}</defs>`,
      box(W * .1, H * .55, W * .5, H * .4, W * .1, "#b8933f", "#7c1e2c") +
      box(W * .5, H * .4, W * .42, H * .34, W * .08, "#e6dcc4", "#b8933f") +
      box(W * .28, H * .2, W * .34, H * .28, W * .07, "#7c1e2c", "#d8bd7d") +
      bow(W * .45, H * .2, W * .06) + bow(W * .71, H * .4, W * .05) + bow(W * .35, H * .55, W * .055),
      "xMidYMid meet");
  }

  /* ---- pequenas peças p/ pontos decorativos ------------------- */
  function ornCluster(vb) {
    const [W, H] = vb.split(" ").map(Number);
    return svg(vb, `<defs>${G.gold}${G.goldSoft}</defs>`,
      ornament(W * .3, H * .42, Math.min(W, H) * .2, "gold", 0) +
      ornament(W * .62, H * .58, Math.min(W, H) * .16, "bordo", 0) +
      ornament(W * .48, H * .3, Math.min(W, H) * .12, "green", 0), "xMidYMid meet");
  }
  function garland(vb) {
    const [W, H] = vb.split(" ").map(Number);
    const r = rng(5);
    const greens = ["#14331f", "#1c4a2f", "#2b613f", "#367049"];
    const rope = (t) => H * .16 + Math.sin(t * Math.PI) * H * .52;   // catenária
    let g = "";
    const N = 130;
    for (let i = 0; i <= N; i++) {
      const t = i / N, x = t * W, y = rope(t);
      for (let j = 0; j < 4; j++) {
        const ang = Math.PI / 2 + (j - 1.5) * .42 + (r() - .5) * .3;
        const len = H * (.36 + r() * .34);
        g += frond(x + (r() - .5) * W * .01, y, len, ang, len * (.14 + r() * .1), len * (.16 + r() * .05), greens[(i + j) % 4]);
      }
    }
    // fita dourada ondulada sobre a corda
    let ribbon = `M 0 ${F(rope(0))}`;
    for (let i = 1; i <= 24; i++) {
      const t = i / 24;
      ribbon += ` Q ${F((t - .02) * W)} ${F(rope(t - .02) + (i % 2 ? -H * .12 : H * .12))} ${F(t * W)} ${F(rope(t))}`;
    }
    g += `<path d="${ribbon}" fill="none" stroke="url(#gold)" stroke-width="${F(H * .04)}" stroke-linecap="round" opacity=".9"/>`;
    for (let i = 1; i < 7; i++) {
      const t = i / 7;
      g += ornament(t * W, rope(t) + H * .16, H * .085, i % 2 ? "gold" : "bordo", rope(t) + H * .02);
    }
    g += cone(W * .3, rope(.3) + H * .1, H * .06) + cone(W * .68, rope(.68) + H * .09, H * .055);
    return svg(vb, `<defs>${G.gold}${G.goldSoft}</defs>`, g, "xMidYMid slice");
  }

  const CSS = `<style>.art-tw{animation:arttw 3.2s ease-in-out infinite}@keyframes arttw{0%,100%{opacity:.3}50%{opacity:1}}@media(prefers-reduced-motion:reduce){.art-tw{animation:none;opacity:.85}}</style>`;
  function withCss(str) { return str.replace("<defs>", "<defs>" + CSS); }

  window.SVG = {
    /* fotos entram por config; estes são fallback / cenas próprias */
    "hero-tree":      () => withCss(pineTree("760 1040", { seed: 11, glow: true, lights: true, par: "xMidYMid meet" })),
    "showcase-tree":  () => pineTree("760 1000", { seed: 7 }),
    "reel-tree":      () => withCss(pineTree("760 1120", { seed: 44, lights: true })),
    "offer-tree":     () => withCss(pineTree("820 1180", { seed: 33, glow: true, lights: true })),
    "detail-orn":     () => ornCluster("640 640"),
    "detail-wreath":  () => wreath("720 720"),
    "detail-gifts":   () => gifts("760 620"),
    "garland":        () => garland("1800 340"),
    /* peças de identidade */
    laurel:  (seed) => laurel("360 300", seed),
    corner:  () => corner(200),
    flourish:() => flourish("520 90"),
    sparkle: () => sparkle(60),
    topper:  () => topper(160),
    wreath:  () => wreath("720 720"),
    bowMark: () => svg("160 160", `<defs>${G.gold}${G.goldSoft}</defs>`, bow(80, 60, 42), "xMidYMid meet"),
  };
})();
