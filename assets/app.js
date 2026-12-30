import ICONS from "./icones.js?v=7";
document.documentElement.classList.add("js");

// ───────── Símbolos das ferramentas e plataformas ─────────
const TOOL_SLUG = { "ClickUp": "clickup", "Trello": "trello", "Asana": "asana", "Notion": "notion", "Google Analytics 4": "googleanalytics", "Search Console": "googlesearchconsole", "Looker Studio": "looker", "Google Sheets": "googlesheets", "Meta Ads": "meta", "Google Ads": "googleads", "RD Station": "rdstation", "Manychat": "manychat", "WhatsApp": "whatsapp", "Claude": "claude", "Claude Code": "claude", "ChatGPT": "openai", "Photoshop": "adobephotoshop", "CapCut": "capcut", "Instagram": "instagram", "LinkedIn": "linkedin", "YouTube": "youtube", "TikTok": "tiktok", "Canva": "canva", "Illustrator": "adobeillustrator", "Loja Integrada": "lojaintegrada", "Meta Business Suite": "meta", "YouTube Studio": "youtube", "Funnelytics": "funnelytics" };
const lum = (hex) => { const n = parseInt(hex.slice(1), 16); return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
const icon = (slug, light) => {
  const i = ICONS[slug];
  if (!i) return "";
  if (i.img) return `<img class="ico ico-img" src="${i.img}" alt="" aria-hidden="true">`;
  let c = i.c;
  if (!light && lum(c) < 0.3) c = "#F2EEE8";
  if (light && lum(c) > 0.85) c = "#0E0C13";
  return `<svg class="ico" viewBox="${i.vb || "0 0 24 24"}" aria-hidden="true"><path fill="${c}" d="${i.d}"/></svg>`;
};
// O símbolo só entra onde a ferramenta ganha destaque: nos chips (círculos) e nos bullet points. No texto corrido, não.
const decorateTools = (root = document) => root.querySelectorAll("[data-tool]").forEach((el) => {
  if (el.dataset.deco) return;
  const chip = el.matches(".chips li");
  const bullet = el.closest("li") && !el.closest("p, h2, h3");
  if (!chip && !bullet) return;
  el.dataset.deco = "1";
  el.insertAdjacentHTML("afterbegin", icon(el.dataset.tool, !!el.closest(".claro")));
});
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const coarse = matchMedia("(hover: none) and (pointer: coarse)").matches;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const pad = (n) => String(n).padStart(2, "0");

// ───────── O ticker: um loop de rAF, assinantes com taxa própria ─────────
const subs = new Set();
let rafId = 0;
const loop = (t) => { rafId = requestAnimationFrame(loop); for (const s of [...subs]) if (t - s.last > s.fr()) { s.last = t; s.cb(t); } };
// Quem está perto da tela (com folga de 120px). Os loops consultam isto antes de medir qualquer coisa.
const perto = new Set();
const ioPerto = new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? perto.add(e.target) : perto.delete(e.target))), { rootMargin: "120px 0px" });
const vigiar = (el) => { if (el) ioPerto.observe(el); return el; };
const subscribe = (cb, fr = () => 0) => { const s = { cb, fr, last: 0 }; subs.add(s); if (!rafId) rafId = requestAnimationFrame(loop); return () => subs.delete(s); };

let lenis = null;
if (!reduced) {
  try {
    const { default: Lenis } = await Promise.race([import("https://cdn.jsdelivr.net/npm/lenis@1.3.26/dist/lenis.mjs"), new Promise((_, no) => setTimeout(() => no(new Error("timeout")), 3000))]);
    lenis = new Lenis({ smoothWheel: true });
    subscribe((t) => lenis.raf(t));
  } catch (e) { console.warn("Lenis indisponível, rolagem nativa.", e); }
}
const scrollTo = (target) => {
  if (lenis) lenis.scrollTo(target);
  else if (typeof target === "number") window.scrollTo({ top: target, behavior: reduced ? "auto" : "smooth" });
  else target.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
};
document.addEventListener("click", (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  const id = a.getAttribute("href");
  if (id.length < 2) return;
  const el = $(id);
  if (!el) return;
  e.preventDefault();
  scrollTo(id === "#inicio" ? 0 : el);
});

// ───────── A mola (tension, friction, massa 1, passos de 1 ms) ─────────
const springs = new Set();
class Spring {
  constructor(value, cfg, onUpdate) { this.v = value; this.vel = 0; this.target = value; this.k = cfg.tension; this.c = cfg.friction; this.prec = cfg.prec ?? 0.001; this.onUpdate = onUpdate; this.timer = 0; }
  to(target, delay = 0) {
    clearTimeout(this.timer);
    const go = () => { this.target = target; if (reduced) { this.v = target; this.vel = 0; this.onUpdate?.(this.v); return; } springs.add(this); };
    delay > 0 ? (this.timer = setTimeout(go, delay)) : go();
    return this;
  }
  step(ms) {
    const n = Math.min(64, Math.round(ms));
    for (let i = 0; i < n; i++) { const f = -this.k * (this.v - this.target) - this.c * this.vel; this.vel += f * 0.001; this.v += this.vel * 0.001; }
    const rest = Math.abs(this.vel) < this.prec * 10 && Math.abs(this.target - this.v) < this.prec;
    if (rest) { this.v = this.target; this.vel = 0; }
    this.onUpdate?.(this.v);
    return !rest;
  }
}
let springLast = 0;
subscribe((t) => { const dt = springLast ? Math.min(64, t - springLast) : 16; springLast = t; for (const s of [...springs]) if (!s.step(dt)) springs.delete(s); });
const REVEAL = { tension: 90, friction: 26 };

// ───────── Revelações de texto ─────────
const splitEl = (el) => {
  const plain = el.textContent.trim().replace(/\s+/g, " ");
  const wrap = document.createElement("span"); wrap.className = "split"; wrap.setAttribute("aria-hidden", "true");
  const units = [];
  const addWord = (word, cloneOf) => {
    const u = document.createElement("span"); u.className = "u"; u.textContent = word;
    if (cloneOf) { const c = cloneOf.cloneNode(false); c.textContent = word; u.textContent = ""; u.appendChild(c); }
    if (units.length) wrap.append(" ");
    wrap.appendChild(u); units.push(u);
  };
  for (const node of [...el.childNodes]) {
    if (node.nodeType === 3) node.textContent.split(/\s+/).filter(Boolean).forEach((w) => addWord(w));
    else if (node.nodeType === 1) {
      if (node.classList.contains("ponto") && units.length) { const p = document.createElement("span"); p.className = "ponto"; p.textContent = node.textContent; units[units.length - 1].appendChild(p); continue; }
      node.textContent.split(/\s+/).filter(Boolean).forEach((w) => addWord(w, node));
    }
  }
  const sr = document.createElement("span"); sr.className = "sr"; sr.textContent = plain;
  el.textContent = ""; el.append(sr, wrap);
  return units;
};
const groups = { hero: [], "hero-fim": [] };
const play = (el) => {
  if (el._played) return; el._played = true;
  const delay = +(el.dataset.delay || 0);
  if (el._units) {
    const stagger = +(el.dataset.stagger || 30);
    el._units.forEach((u, i) => new Spring(0, REVEAL, (v) => { u.style.opacity = v; u.style.transform = `translateY(${(1 - v) * 0.35}em)`; }).to(1, delay + i * stagger));
  } else if (el.hasAttribute("data-rise")) {
    new Spring(0, REVEAL, (v) => { el.style.opacity = v; el.style.transform = v >= 1 ? "" : `translateY(${(1 - v) * 0.75}rem)`; }).to(1, delay);
  } else new Spring(0, REVEAL, (v) => { el.style.opacity = v; }).to(1, delay);
};
const io = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) { play(e.target); io.unobserve(e.target); } }), { rootMargin: "0px 0px -10% 0px" });
const initReveals = () => {
  $$("[data-split]").forEach((el) => { el._units = splitEl(el); el._units.forEach((u) => { u.style.opacity = 0; u.style.transform = "translateY(.35em)"; }); });
  $$("[data-split], [data-rise], [data-fade]").forEach((el) => { const g = el.dataset.group; if (g && groups[g]) groups[g].push(el); else io.observe(el); });
};

// ───────── Pilha: o hero fica preso e recua quando o Sobre passa por cima ─────────
const initStack = () => {
  const layer = $(".stack > .layer"), inner = $(".layer-inner", layer), shade = $(".shade", layer), next = $(".layer-last");
  const pinned = matchMedia("(min-width: 1024px) and (min-height: 701px)");
  let queued = false;
  const apply = () => {
    queued = false;
    if (!pinned.matches || reduced) { inner.style.transform = ""; shade.style.opacity = "0"; return; }
    const p = clamp01(1 - next.getBoundingClientRect().top / (innerHeight || 1));
    inner.style.transform = p > 0 ? `scale(${1 - 0.1 * p})` : "";
    shade.style.opacity = `${0.55 * p}`;
    inner.style.visibility = p >= 1 ? "hidden" : "visible";
  };
  const q = () => { if (!queued) { queued = true; requestAnimationFrame(apply); } };
  addEventListener("scroll", q, { passive: true }); addEventListener("resize", q); apply();
};

// ───────── Costura em pixel entre o bloco escuro e o claro ─────────
const initSeams = () => {
  const SOLID_UNTIL = 0.16, LIFT = 2, ACCENT = 0.06, CELL = 22;
  const noise = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
  $$("[data-seam]").forEach((canvas) => {
    const ctx = canvas.getContext("2d"), surface = canvas.dataset.seam;
    let last = -1, w = 0, h = 0, ratio = 1;
    const size = () => { ratio = Math.min(devicePixelRatio || 1, 2); w = canvas.clientWidth; h = canvas.clientHeight; canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio); last = -1; };
    const render = (progress) => {
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.clearRect(0, 0, w, h);
      const cols = Math.ceil(w / CELL), rows = Math.ceil(h / CELL), lift = progress * LIFT;
      for (let y = 0; y < rows; y++) {
        const depth = y / Math.max(1, rows - 1) + lift; if (depth > 1) break;
        const solid = depth <= SOLID_UNTIL, fade = clamp01(1 - (depth - SOLID_UNTIL) / (1 - SOLID_UNTIL));
        if (!solid && fade <= 0) break;
        for (let x = 0; x < cols; x++) {
          if (!solid) { if ((x + y) % 2 !== 0) continue; if (noise(x, y) > fade) continue; }
          ctx.fillStyle = !solid && noise(x + 101, y + 57) < ACCENT ? "#FF7A1A" : surface;
          ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
        }
      }
    };
    // No celular, a barra do navegador dispara "resize" ao rolar; só redimensiona se o tamanho mudou de fato
    // (redimensionar apaga o canvas, e era isso que fazia a costura piscar).
    size(); addEventListener("resize", () => { if (canvas.clientWidth === w && canvas.clientHeight === h) return; size(); });
    vigiar(canvas);
    subscribe(() => {
      if (!perto.has(canvas)) return;
      const r = canvas.getBoundingClientRect();
      if (r.bottom < -50 || r.top > innerHeight + 50) return;
      const k = reduced ? 1 : Math.round(clamp01(1 - r.top / innerHeight) * 200) / 200;
      if (k !== last) { last = k; render(k); }
    }, () => 10);
  });
};

// ───────── 1 · Hero: o vídeo toca uma vez; no fim, só os gradientes seguem se movendo ─────────
const initHero = () => {
  const hero = $("#inicio"), video = $(".hero-video", hero), veil = $(".veil"), meter = $(".veil i");
  const glows = $$(".glow", hero), logo = $(".hero-logo", hero);
  let started = false, ended = false, glowAt = 0, t0 = performance.now(); let glowSprings = [];
  const progress = new Spring(0, { tension: 10, friction: 30 }, (v) => (meter.style.transform = `scaleX(${v})`));
  progress.to(0.7);

  // O vídeo é 16:9. Na paisagem, cobre a tela. No retrato, o enquadramento acompanha a assinatura.
  const layout = () => {
    const W = hero.clientWidth, H = hero.clientHeight;
    let w, h, x, y;
    if (W / H >= 1.15) { w = Math.max(W, H * 16 / 9); h = w * 9 / 16; x = (W - w) / 2; y = (H - h) / 2; video.classList.remove("retrato"); }
    // a assinatura ocupa ~52% da largura do vídeo, centrada: aqui ela passa a ocupar ~86% da tela
    else { w = W / 0.6; h = w * 9 / 16; x = (W - w) / 2; y = H * 0.46 - h / 2; video.classList.add("retrato"); }
    Object.assign(video.style, { width: `${w}px`, height: `${h}px`, left: `${x}px`, top: `${y}px` });
  };
  layout(); addEventListener("resize", layout);

  const lift = () => {
    if (started) return; started = true;
    progress.k = 170; progress.c = 26; progress.to(1);
    new Spring(1, { tension: 70, friction: 24 }, (v) => (veil.style.opacity = v)).to(0, 200);
    setTimeout(() => veil.remove(), 1600);
    groups.hero.forEach(play);
    if (reduced) { showEnd(true); return; }
    video.play().catch(() => { showEnd(true); retryOnTouch(); });
  };
  // Alguns celulares (iPhone em economia de energia, por exemplo) barram o vídeo automático.
  // Nesse caso a marca fica parada e o vídeo toca no primeiro toque ou clique na página.
  const retryOnTouch = () => {
    const evs = ["touchstart", "pointerdown", "keydown"];
    const go = () => {
      evs.forEach((e) => removeEventListener(e, go, true));
      video.currentTime = 0;
      video.play().then(() => {
        ended = false; hero.classList.remove("sem-video");
        glowSprings.forEach((s) => s && s.to(0)); glowSprings = [];
      }).catch(() => {});
    };
    evs.forEach((e) => addEventListener(e, go, { capture: true, passive: true }));
  };
  // Fim do vídeo: o último quadro fica; por cima, luzes do gradiente passam a se mover devagar.
  const showEnd = (semVideo) => {
    if (ended) return; ended = true; glowAt = performance.now();
    if (semVideo) hero.classList.add("sem-video");
    groups["hero-fim"].forEach(play);
    glowSprings.forEach((s) => s.to(0)); glowSprings = glows.map((g, i) => new Spring(0, { tension: 20, friction: 20 }, (v) => (g.style.opacity = v * (semVideo ? 1 : 0.75))).to(1, i * 250) || null);
  };
  video.addEventListener("ended", () => showEnd(false));
  // nome, especialidades e "Conheça o portfólio" entram 1,2 s depois que o vídeo começa, sem esperar o fim
  video.addEventListener("timeupdate", () => { if (video.currentTime > 1.2) groups["hero-fim"].forEach(play); });
  // Alguns servidores não entregam vídeo em partes; nesse caso, baixa inteiro e tenta de novo.
  let retried = false;
  video.addEventListener("error", async () => {
    if (retried) return showEnd(true); retried = true;
    try { const blob = await (await fetch(video.getAttribute("src"))).blob(); video.src = URL.createObjectURL(blob); video.load(); if (started) video.play().catch(() => showEnd(true)); }
    catch { showEnd(true); }
  });
  if (video.readyState >= 3) lift(); else video.addEventListener("canplay", lift, { once: true });
  setTimeout(lift, 3500);

  const W = () => hero.clientWidth, H = () => hero.clientHeight;
  let gpu = false;
  const camada = (on) => { if (on !== gpu) { gpu = on; glows.forEach((g) => (g.style.willChange = on ? "transform, opacity" : "auto")); } };
  subscribe((now) => {
    if (!ended || document.hidden || scrollY > innerHeight * 1.2) return camada(false);
    camada(true);
    const t = (now - t0) / 1000;
    const w = W(), h = H(), m = Math.max(w, h);
    // frio no alto à esquerda, luz embaixo à direita, como no último quadro da assinatura
    const p = [
      [-0.32 * m + Math.sin(t * 0.13) * 0.06 * w, -0.36 * m + Math.cos(t * 0.11) * 0.05 * h],
      [w - 0.46 * m + Math.sin(t * 0.09 + 1) * 0.08 * w, h - 0.4 * m + Math.cos(t * 0.12) * 0.06 * h],
      [w * 0.35 + Math.sin(t * 0.07 + 2) * 0.18 * w - 0.25 * m, h * 0.55 + Math.cos(t * 0.1 + 1) * 0.12 * h - 0.25 * m],
    ];
    glows.forEach((g, i) => (g.style.transform = `translate3d(${p[i][0]}px, ${p[i][1]}px, 0)`));
  }, () => (coarse ? 1000 / 30 : 1000 / 60 - 2));
};

// ───────── Carrossel simples (Sobre, cases, certificados, lâminas) ─────────
const makeSlider = (root) => {
  const view = $(".slider-view", root), track = $(".slider-track", root);
  const leg = $(".slide-leg", root), dotsBox = $(".dots", root), cont = $(".slide-n", root);
  let n = 0, idx = 0, drag = null;
  const pos = new Spring(0, { tension: 190, friction: 28 }, (v) => (track.style.transform = `translate3d(${-v * 100}%, 0, 0)`));
  const update = () => {
    const slides = $$(".slide", track); n = slides.length;
    if (dotsBox) dotsBox.innerHTML = slides.map((_, i) => `<button aria-label="Ir para ${i + 1}" ${i === idx ? 'aria-current="true"' : ""}></button>`).join("");
    if (leg) { const img = $("img", slides[idx]); leg.textContent = img?.dataset.leg || ""; }
    if (cont) cont.textContent = `${pad(idx + 1)} / ${pad(n)}`;
    slides.forEach((s, i) => s.setAttribute("aria-hidden", i !== idx));
  };
  const go = (k) => { idx = (k + n) % n; pos.to(idx); update(); root.dispatchEvent(new CustomEvent("slide", { detail: idx })); };
  $(".prev", root)?.addEventListener("click", () => go(idx - 1));
  $(".next", root)?.addEventListener("click", () => go(idx + 1));
  dotsBox?.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) go([...dotsBox.children].indexOf(b)); });
  view.tabIndex = 0;
  view.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") { e.preventDefault(); go(idx + 1); } if (e.key === "ArrowLeft") { e.preventDefault(); go(idx - 1); } });
  view.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, dx: 0 }; view.setPointerCapture(e.pointerId); });
  view.addEventListener("pointermove", (e) => { if (!drag) return; drag.dx = e.clientX - drag.x; pos.v = idx - drag.dx / view.clientWidth; pos.target = pos.v; track.style.transform = `translate3d(${-pos.v * 100}%, 0, 0)`; });
  const end = () => { if (!drag) return; const th = view.clientWidth * 0.15, dx = drag.dx; drag = null; if (dx < -th) go(idx + 1); else if (dx > th) go(idx - 1); else pos.to(idx); };
  view.addEventListener("pointerup", end); view.addEventListener("pointercancel", end);
  update();
  return { reset() { idx = 0; pos.v = 0; pos.target = 0; track.style.transform = "translate3d(0, 0, 0)"; update(); }, go };
};

// ───────── 3 · Trajetória: vertical no celular e no tablet, deitada no computador ─────────
const deitada = matchMedia("(min-width: 1024px)");
const TRAJ = [
  { ano: "2017\u00a0–\u00a02019", onde: "EEEP Leonel de Moura Brizola", papel: "Técnico em Produção de Moda e Styling", txt: "Onde comecei a produzir conteúdo: cena, luz, foto e narrativa." },
  { ano: "2020\u00a0–\u00a02021", onde: "AGP Marketing", papel: "Assistente de Marketing e Produção de Moda", txt: "Meu primeiro trabalho no digital, em agência: atuação B2B, com conteúdo para marcas de moda, inclusive do atacado, e marketing de influência." },
  { ano: "2021", onde: "Fargo\u00a0· Bolsas e sapatos", papel: "Assistente de Marketing e E\u2060-\u2060commerce", txt: "Social media e e\u2060-\u2060commerce com foco em conversão: campanhas, influenciadores e lançamentos de coleção. Em paralelo, atendia como freelancer várias marcas ao mesmo tempo, como UAU Conceito, La Reine e Theresa Montenegro." },
  { ano: "2022", onde: "Freelancer", papel: "Marketing digital", txt: "Criação e otimização de campanhas no Meta Ads para clientes: segmentação, remarketing, gestão de orçamento e testes A/B de criativos." },
  { ano: "2023 – 2025", onde: "Desenrolado · Enem Action (YDUQS)", papel: "Analista de Marketing Digital", txt: "Growth marketing e inbound para o Enem Action: geração de leads, CRM e nutrição no RD Station, testes A/B de criativos, análise no GA4 e retenção da base." },
  { ano: "2025 – hoje", onde: "Cineteatro São Luiz", papel: "Supervisor de Marketing Digital", txt: "Entrei em ago/2025 como Analista de Marketing e assumi a supervisão em abr/2026. Funil de vendas dos eventos, testes A/B, dados para a curadoria e orientação da equipe criativa." },
];
const initTimeline = () => {
  const list = $(".tl"), section = $("#trajetoria"), float = $(".tl-float");
  list.insertAdjacentHTML("beforeend", TRAJ.map((t, i) => `
    <li class="tl-item" data-i="${i}" style="--c:${i + 1}">
      <div class="tl-head" tabindex="0" aria-describedby="tl-t${i}">
        <i class="tl-dot" aria-hidden="true"></i>
        <span class="tl-ano">${t.ano}</span><b>${t.onde}</b><span>${t.papel}</span>
        <div class="tl-texto" id="tl-t${i}"><p>${t.txt}</p></div>
      </div>
    </li>`).join(""));
  const items = $$(".tl-item", list);
  items.forEach((it, i) => it.querySelector(".tl-head").setAttribute("data-rise", "") || it.querySelector(".tl-head").setAttribute("data-delay", "0"));

  // O pop-up flutuante segue o cursor, com um pouco de atraso.
  const fx = new Spring(0, { tension: 220, friction: 26 }, () => {}), fy = new Spring(0, { tension: 220, friction: 26 }, () => {});
  const fo = new Spring(0, { tension: 260, friction: 26 }, (v) => { float.style.opacity = v; });
  let ativo = -1;
  const place = () => { float.style.transform = `translate3d(${fx.v}px, ${fy.v}px, 0)`; };
  fx.onUpdate = place; fy.onUpdate = place;
  // o texto abre do outro lado da linha, onde a coluna está vazia, centrado na altura do item
  const alvo = (i) => {
    const head = $(".tl-head", items[i]), r = head.getBoundingClientRect(), rail = list.getBoundingClientRect();
    // deitada: o quadro abre colado no item, por cima dos de cima e por baixo dos de baixo (vira se não couber na tela)
    if (deitada.matches) {
      const w = float.offsetWidth, hh = float.offsetHeight, emCima = i % 2 === 0;
      const x = Math.min(innerWidth - w - 16, Math.max(16, r.left));
      let y = emCima ? r.top - hh - 14 : r.bottom + 14;
      if (y < 16) y = r.bottom + 14; if (y + hh > innerHeight - 16) y = r.top - hh - 14;
      return [x, y];
    }
    const meio = rail.left + rail.width / 2, w = float.offsetWidth, h = float.offsetHeight;
    const x = r.left < meio ? meio + 48 : meio - 48 - w;
    const y = Math.min(innerHeight - h - 16, Math.max(16, r.top + r.height / 2 - h / 2));
    return [x, y];
  };
  const show = (i) => {
    if (!TRAJ[i].txt) return; // item ainda sem descrição: só período e título
    if (ativo !== i) { ativo = i; $(".rotulo", float).textContent = `${TRAJ[i].ano}\u00a0· ${TRAJ[i].onde}`; $("p", float).textContent = TRAJ[i].txt; }
    const [x, y] = alvo(i);
    if (fo.target < 1) { fx.v = fx.target = x; fy.v = fy.target = y; place(); }
    fx.to(x); fy.to(y); fo.to(1);
  };
  const hide = () => { fo.to(0); ativo = -1; };
  subscribe(() => { if (ativo < 0) return; const [x, y] = alvo(ativo); fx.to(x); fy.to(y); }, () => 50);
  items.forEach((it, i) => {
    const head = $(".tl-head", it);
    head.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") show(i); });
    head.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") hide(); });
    head.addEventListener("focus", () => show(i));
    head.addEventListener("blur", hide);
    head.addEventListener("click", () => { if (innerWidth <= 720 && TRAJ[i].txt) it.classList.toggle("open"); });
    head.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && innerWidth <= 720 && TRAJ[i].txt) { e.preventDefault(); it.classList.toggle("open"); } });
  });
  addEventListener("scroll", () => { if (fo.target > 0) hide(); }, { passive: true });

  // O trilho: fio que avança com a rolagem e uma brasa na ponta (o símbolo nunca gira).
  const rail = $(".tl-rail svg");
  const runS = new Spring(0, { tension: 140, friction: 30 }, () => {});
  const BRASA = `<defs><radialGradient id="bg1"><stop offset="0" stop-color="#FFB547" stop-opacity=".9"/><stop offset=".4" stop-color="#FF7A1A" stop-opacity=".4"/><stop offset="1" stop-color="#FF7A1A" stop-opacity="0"/></radialGradient></defs>`;
  let lastRun = -1, geo = "", fio = null, fioLen = 0, xs = [];
  // deitada: o fio é uma curva que passa por todos os pontos, alternando em cima e embaixo, e segue tracejado depois de "hoje"
  const montar = (r) => {
    const k = `${Math.round(r.width)}x${Math.round(r.height)}`;
    if (k === geo) return; geo = k; lastRun = -1;
    const pts = items.map((it) => { const d = $(".tl-dot", it).getBoundingClientRect(); return [d.left + d.width / 2 - r.left, d.top + d.height / 2 - r.top]; });
    const passo = pts.length > 1 ? pts[1][0] - pts[0][0] : 120;
    const seg = (a, b) => { const m = a[0] + (b[0] - a[0]) / 2; return ` C ${m} ${a[1]} ${m} ${b[1]} ${b[0]} ${b[1]}`; };
    let d = `M ${pts[0][0]} ${pts[0][1]}`; for (let i = 1; i < pts.length; i++) d += seg(pts[i - 1], pts[i]);
    const cauda = d + seg(pts.at(-1), [pts.at(-1)[0] + passo, (pts.at(-2) || pts[0])[1]]);
    rail.setAttribute("viewBox", `0 0 ${r.width} ${r.height}`);
    rail.innerHTML = `${BRASA}<path d="${cauda}" fill="none" stroke="rgba(14,12,19,.2)" stroke-dasharray="4 6"/>
      <path class="tl-fio" d="${d}" fill="none" stroke="#0E0C13" stroke-opacity=".7" stroke-width="1.25"/>
      <circle class="halo" r="14" fill="url(#bg1)"/><circle class="ponta" r="4.5" fill="#FF7A1A"/>`;
    fio = $(".tl-fio", rail); fioLen = fio.getTotalLength(); xs = pts.map((p) => p[0]);
  };
  vigiar(list);
  subscribe(() => {
    if (!perto.has(list)) return;
    const r = list.getBoundingClientRect();
    if (r.bottom < -100 || r.top > innerHeight + 100) return;
    if (deitada.matches) {
      montar(r);
      runS.to(clamp01((innerHeight * 0.82 - r.top) / (r.height + innerHeight * 0.2)));
      const run = runS.v * fioLen;
      if (Math.abs(run - lastRun) < 0.3) return;
      lastRun = run;
      fio.setAttribute("stroke-dasharray", `${run} ${fioLen + 10}`);
      const p = fio.getPointAtLength(run);
      for (const c of rail.querySelectorAll("circle")) { c.setAttribute("cx", p.x); c.setAttribute("cy", p.y); }
      items.forEach((it, i) => it.classList.toggle("passou", xs[i] <= p.x + 1));
      return;
    }
    geo = "";
    const H = r.height;
    const p = clamp01((innerHeight * 0.6 - r.top) / (H || 1));
    runS.to(p);
    const run = runS.v * H;
    if (Math.abs(run - lastRun) > 0.3) {
      lastRun = run;
      rail.setAttribute("viewBox", `0 0 24 ${H}`);
      rail.innerHTML = `<line x1="12" y1="0" x2="12" y2="${H}" stroke="rgba(14,12,19,.2)" stroke-dasharray="4 6"/>
        <rect x="11.5" y="0" width="1" height="${run}" fill="#0E0C13" opacity=".7"/>
        <circle cx="12" cy="${run}" r="14" fill="url(#bg1)"/><circle cx="12" cy="${run}" r="4.5" fill="#FF7A1A"/>${BRASA}`;
      items.forEach((it) => { const ir = it.getBoundingClientRect(); it.classList.toggle("passou", ir.top + ir.height / 2 - r.top <= run + 2); });
    }
  });
};

// ───────── 4 · O que eu faço: um baralho de resultados ─────────
// Números sempre com a fonte embaixo. `num` é o número que conta; `uni`, a unidade.
const FRENTES = [
  { n: "01", rotulo: "Funil", frente: "Funil de vendas e conversão (CRO)", onde: "Cineteatro São Luiz", pre: "", num: 26, casas: 0, uni: "%", metrica: "de conversão de visita para ingresso vendido (26 a cada 100 visitas)", base: "56 eventos na Sympla em 2026: 29% de visita para checkout, 47 mil ingressos e mais de R$\u00a03,5\u00a0milhões em receita bruta.", caso: "csl" },
  { n: "02", rotulo: "Receita", frente: "Análise de receita", onde: "Cineteatro São Luiz", pre: "", num: 80.5, casas: 1, uni: "%", metrica: "da arrecadação de 2026 veio de 20% dos eventos", base: "Identificado na curva ABC de bilheteria, que apoia decisões da gestão e da curadoria.", caso: "csl" },
  { n: "03", rotulo: "Aquisição", frente: "Inbound e geração de leads", onde: "Enem Action · YDUQS", pre: "", num: 44.5, casas: 1, uni: "%", metrica: "dos leads do grupo YDUQS em 2024 vieram do Enem Action", base: "Por meio de campanhas que desenvolvi com copy, fluxos de nutrição e testes A/B de criativos.", caso: "ea" },
  { n: "04", rotulo: "Conversão", frente: "Conversão (CRO)", onde: "Simuladão do Enem Action", pre: "+", num: 12.9, casas: 1, uni: "%", metrica: "de aumento relativo na taxa de conversão", base: "De 2023 para 2024, com campanhas de prova social.", caso: "ea" },
];
const initFaz = () => {
  const section = $("#o-que-faco"), canvas = $(".faz-canvas"), pilha = $(".deck-pilha", section);
  const fmt = (v, casas) => v.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });
  // card enxuto: Unbounded só no número, Manrope no resto; sem ícones, para o crepúsculo ao fundo respirar
  pilha.innerHTML = FRENTES.map((r, i) => `<article class="carta" data-i="${i}" aria-label="${r.n} de ${pad(FRENTES.length)}: ${r.frente}">
      <div class="carta-topo"><div><p class="carta-frente">${r.frente}</p><p class="carta-onde">${r.onde}</p></div></div>
      <div class="carta-corpo">
        <p class="carta-num"><b aria-label="${r.pre}${fmt(r.num, r.casas)}${r.uni}"><span aria-hidden="true">${r.pre}<i data-num="${r.num}" data-casas="${r.casas}">${fmt(r.num, r.casas)}</i>${r.uni}</span></b></p>
        <p class="carta-metrica">${r.metrica}</p>
        <p class="carta-fonte">${r.base}</p>
        <a class="btn carta-btn" href="#cases" data-cases-filtro="${r.caso}">Ver cases relacionados <svg viewBox="0 0 13.7 10.7" aria-hidden="true"><path d="M0 5.35H13M8 10.35L13 5.35L8 .35" stroke="currentColor" fill="none"/></svg></a>
      </div>
    </article>`).join("");
  const cartas = $$(".carta", pilha), N = cartas.length, contador = $(".deck-n b", section);
  let atual = 0, ocupado = false, visto = false;
  // ignição: o número do card da frente conta do zero
  const contar = (carta) => {
    const el = $("[data-num]", carta), alvo = +el.dataset.num, casas = +el.dataset.casas;
    if (reduced) return;
    const t0 = performance.now(), dur = 900;
    const passo = (now) => { const t = Math.min(1, (now - t0) / dur), e = 1 - (1 - t) ** 3; el.textContent = fmt(alvo * e, casas); if (t < 1) requestAnimationFrame(passo); };
    el.textContent = fmt(0, casas); requestAnimationFrame(passo);
  };
  const posicionar = () => {
    cartas.forEach((c, i) => { const k = (i - atual + N) % N; c.dataset.pos = k; c.style.setProperty("--k", k); c.setAttribute("aria-hidden", String(k !== 0)); $$("a", c).forEach((a) => (a.tabIndex = k ? -1 : 0)); });
    contador.textContent = pad(atual + 1);
  };
  const ir = (dir) => {
    if (ocupado) return;
    const sai = cartas[atual];
    atual = (atual + dir + N) % N;
    if (reduced) { posicionar(); return; }
    ocupado = true;
    if (dir > 0) {
      // o da frente sai para a esquerda e volta para o fundo do baralho
      sai.classList.add("sai");
      setTimeout(() => { sai.classList.remove("sai"); posicionar(); contar(cartas[atual]); ocupado = false; }, 380);
    } else {
      // o do fundo volta pela esquerda para a frente
      posicionar(); const vem = cartas[atual]; vem.classList.add("entra"); contar(vem);
      setTimeout(() => { vem.classList.remove("entra"); ocupado = false; }, 500);
    }
  };
  posicionar();
  $(".deck-nav .prev", section).addEventListener("click", () => ir(-1));
  $(".deck-nav .next", section).addEventListener("click", () => ir(1));
  pilha.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") { e.preventDefault(); ir(1); } else if (e.key === "ArrowLeft") { e.preventDefault(); ir(-1); } });
  // arrastar para o lado também passa o card
  let x0 = null;
  pilha.addEventListener("pointerdown", (e) => { if (e.target.closest("a")) return; x0 = e.clientX; });
  addEventListener("pointerup", (e) => { if (x0 === null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 40) ir(dx < 0 ? 1 : -1); });
  new IntersectionObserver(([e]) => { if (e.isIntersecting && !visto) { visto = true; contar(cartas[atual]); } }, { threshold: 0.5 }).observe(pilha);

  // Fundo: a retícula de pontos e, sob o cursor, a régua de pixel (braços na linha e na coluna, pontos virando quadrados)
  // Celular e tablet: a retícula animada derrubava a página (tela branca); lá os pontos são fixos, desenhados em CSS
  if (coarse || matchMedia("(max-width: 900px), (pointer: coarse)").matches) { canvas.remove(); section.classList.add("faz-pontos"); return; }
  const ctx = canvas.getContext("2d");
  let W = 1, H = 1, ratio = 1, baked = null, last = 0, parado = false;
  const PITCH = 13;
  const build = () => {
    W = section.clientWidth; H = section.clientHeight; ratio = Math.min(devicePixelRatio || 1, coarse ? 1 : 2);
    canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio);
    baked = document.createElement("canvas"); baked.width = canvas.width; baked.height = canvas.height;
    const b = baked.getContext("2d"); b.setTransform(ratio, 0, 0, ratio, 0, 0); b.fillStyle = "rgba(242,238,232,.12)"; b.beginPath();
    for (let y = PITCH / 2; y < H; y += PITCH) for (let x = PITCH / 2; x < W; x += PITCH) { b.moveTo(x + 1.2, y); b.arc(x, y, 1.2, 0, 6.2832); }
    b.fill(); parado = false;
  };
  const pointer = { x: 0, y: 0, on: false }, light = { x: 0, y: 0, heat: 0, spread: 0 };
  const frame = () => {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.drawImage(baked, 0, 0); ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (light.heat <= 0.01) return;
    const ci = Math.round((light.x - PITCH / 2) / PITCH), cj = Math.round((light.y - PITCH / 2) / PITCH), reach = 320 * light.spread;
    const sq = (i, j, v) => { if (v < 0.3 || (i + j) & 1) return; const x = PITCH / 2 + i * PITCH, y = PITCH / 2 + j * PITCH, s = PITCH * (0.7 + 0.3 * Math.min(1, (v - 0.3) / 0.7)); ctx.fillStyle = v > 0.8 ? "#FFE3B8" : v > 0.5 ? "#FFB547" : "#FF7A1A"; ctx.fillRect(x - s / 2, y - s / 2, s, s); };
    const span = Math.ceil(reach / PITCH);
    for (let k = -span; k <= span; k++) { const v = (1 - Math.abs(k * PITCH) / Math.max(reach, 1)) * 0.82 * light.heat; sq(ci + k, cj, v); sq(ci, cj + k, v); }
    for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const d = Math.hypot(i, j) * PITCH / 54; if (d < 1) sq(ci + i, cj + j, (1 - d) * (1 - d) * 0.95 * light.heat); }
  };
  build(); new ResizeObserver(build).observe(section);
  if (!reduced && !coarse) {
    addEventListener("pointermove", (e) => { const r = section.getBoundingClientRect(); pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top; pointer.on = pointer.x >= 0 && pointer.y >= 0 && pointer.x <= r.width && pointer.y <= r.height && !e.target.closest(".deck"); }, { passive: true });
    document.addEventListener("pointerleave", () => (pointer.on = false));
  }
  vigiar(section);
  subscribe((now) => {
    if (!perto.has(section)) { last = 0; return; }
    const r = section.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now;
    const want = pointer.on ? 0.95 : 0;
    if (light.heat <= 0.001 && want > 0) { light.x = pointer.x; light.y = pointer.y; }
    else if (dt) {
      const px = light.x, py = light.y, k = 1 - Math.exp(-dt / 0.07);
      light.x += (pointer.x - light.x) * k; light.y += (pointer.y - light.y) * k;
      const ws = Math.max(0, 1 - Math.hypot(light.x - px, light.y - py) / dt / 900);
      light.spread += (ws - light.spread) * (1 - Math.exp(-dt / (ws > light.spread ? 0.38 : 0.09)));
    }
    light.heat += (want - light.heat) * (1 - Math.exp(-dt / (want > light.heat ? 0.14 : 0.3)));
    const ocioso = light.heat < 0.001 && !pointer.on;
    if (ocioso && parado) return;
    frame(); parado = ocioso;
  }, () => (coarse ? 1000 / 30 : 0));
};

// ───────── 6 · Carrosséis: mesa de baralhos, um por carrossel ─────────
const CARR = [
  { t: "O declínio da atenção", l: "Por que assistir filmes lentos se tornou um desafio?", n: 5 },
  { t: "Filmes não lineares", l: "Nem toda história precisa ser contada do começo ao fim.", n: 6 },
  { t: "Cinema mudo", l: "E se você assistisse a um filme sem trilha sonora?", n: 9 },
  { t: "Existe verdade na ficção?", l: "A linha entre o real e o inventado é mais tênue do que parece.", n: 8 },
  { t: "Série Cênica", l: "Quais histórias moldam o começo do mundo?", n: 5 },
  { t: "Petrouchka", l: "O modernismo que revolucionou a música chega ao São Luiz.", n: 6 },
  { t: "Placar, a revista militante", l: "O futebol nunca foi só futebol.", n: 5 },
];
const initCarousels = () => {
  const ring = $(".anel"), N = CARR.length, nLabel = $(".anel-n");
  const visor = $(".visor"), viewer = $('[data-slider="carrossel"]'), track = $(".slider-track", viewer);
  let cur = 0, shown = -1, slider = null;
  const mini = $(".visor-mini", visor);
  const marca = (k) => $$("button", mini).forEach((b, i) => b.setAttribute("aria-current", i === k));
  mini.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) slider.go($$("button", mini).indexOf(b)); });
  viewer.addEventListener("slide", (e) => marca(e.detail));
  const showCarousel = (i) => {
    if (i === shown) return; shown = i;
    const c = CARR[i];
    track.innerHTML = Array.from({ length: c.n }, (_, k) => `<div class="slide"><img src="assets/carrosseis/c${i + 1}-${pad(k + 1)}.webp" alt="${c.t}, lâmina ${k + 1} de ${c.n}" loading="lazy" decoding="async" draggable="false"></div>`).join("");
    $(".visor-n", visor).textContent = `Carrossel ${pad(i + 1)}\u00a0· ${c.n} lâminas`;
    $("h3", visor).textContent = c.t;
    $(".visor-linha", visor).textContent = c.l;
    mini.innerHTML = Array.from({ length: c.n }, (_, k) => `<button type="button" aria-label="Lâmina ${k + 1}" ${k === 0 ? 'aria-current="true"' : ""}><img src="assets/carrosseis/mini/c${i + 1}-${pad(k + 1)}.webp" alt="" loading="lazy" decoding="async" draggable="false"></button>`).join("");
    if (!slider) slider = makeSlider(viewer); else slider.reset();
    new Spring(0, { tension: 170, friction: 24 }, (v) => { visor.style.opacity = v; }).to(1);
  };
  // cada carrossel é um baralho: a capa na frente e as outras lâminas atrás. O da frente abre em leque.
  // clique num baralho do lado: ele vem para a frente; clique numa carta do da frente: o visor vai para aquela lâmina
  const TORTO = [0, 1.8, -1.6, 2.6, -2.4, 1.2, -3, 3.2, -.8];
  const mostrar = (k) => {
    slider.go(k);
    const r = visor.getBoundingClientRect();
    if (r.top > innerHeight * 0.35 || r.bottom < 0) scrollTo(scrollY + r.top - Math.max(28, (innerHeight - r.height) / 2));
  };
  const items = CARR.map((c, i) => {
    const holder = document.createElement("div");
    holder.className = "baralho";
    holder.style.setProperty("--n", c.n);
    const img = (k) => { const f = `c${i + 1}-${pad(k + 1)}.webp`;
      return `<img src="assets/carrosseis/mini/${f}"${k ? "" : ` srcset="assets/carrosseis/mini/${f} 440w, assets/carrosseis/${f} 809w" sizes="250px"`} alt="" loading="lazy" decoding="async" draggable="false">`; };
    holder.innerHTML = Array.from({ length: c.n }, (_, k) => {
      const at = `class="baralho-carta" data-lamina="${k}" style="--j:${k};--t:${TORTO[k % TORTO.length]}deg;z-index:${c.n - k}"`;
      return k ? `<span ${at} aria-hidden="true">${img(k)}</span>` : `<button type="button" ${at} aria-label="${c.t}, carrossel com ${c.n} lâminas">${img(k)}</button>`;
    }).join("");
    holder.addEventListener("click", (e) => {
      const carta = e.target.closest(".baralho-carta"); if (!carta) return;
      if (i !== cur) go(i); else mostrar(+carta.dataset.lamina);
    });
    ring.appendChild(holder);
    return { holder, capa: $("button", holder) };
  });
  // o leque só abre quando a mesa entra na tela
  new IntersectionObserver((es, o) => { if (es.some((e) => e.isIntersecting)) { ring.classList.add("visto"); o.disconnect(); } }, { threshold: 0.45 }).observe(ring);
  let girando = false;
  const rot = new Spring(0, { tension: 120, friction: 22 }, (v) => {
    layout(v);
    const move = rot.vel !== 0 || v !== rot.target;
    if (move !== girando) { girando = move; items.forEach(({ holder }) => (holder.style.willChange = move ? "transform, opacity" : "auto")); }
  });
  // lugares na mesa, do centro para fora: [distância em larguras de carta, escala, opacidade]; o baralho troca de ponta invisível
  const MESA = [[0, 1, 1], [1.42, .78, .62], [2.24, .62, .3], [2.7, .5, 0], [2.7, .5, 0]];
  const MESA_CEL = [[0, 1, 1], [1.02, .66, .42], [1.4, .5, 0], [1.4, .5, 0], [1.4, .5, 0]];
  let larg = 250, lugares = MESA;
  const medir = () => { larg = items[0].holder.offsetWidth; lugares = ring.clientWidth < 600 ? MESA_CEL : MESA; };
  function layout(v) {
    items.forEach(({ holder }, i) => {
      let d = (((i - v) % N) + N) % N; if (d > N / 2) d -= N;
      const m = Math.abs(d), b = Math.floor(m), f = m - b, [x, s, o] = lugares[b].map((q, k) => q + (lugares[b + 1][k] - q) * f);
      holder.style.transform = `translate3d(${Math.sign(d) * x * larg}px, 0, 0) scale(${s})`;
      holder.style.zIndex = String(100 - Math.round(m * 10));
      holder.style.opacity = String(o);
      holder.toggleAttribute("inert", o < 0.15);
    });
  }
  const settle = (k) => {
    cur = ((k % N) + N) % N;
    items.forEach(({ holder, capa }, i) => { holder.classList.toggle("ativo", i === cur); capa.setAttribute("aria-pressed", i === cur); });
    nLabel.textContent = `${pad(cur + 1)} / ${pad(N)}`;
    showCarousel(cur);
  };
  function go(target) {
    // gira pelo caminho mais curto
    let d = ((target - cur) % N + N) % N; if (d > N / 2) d -= N;
    rot.to(rot.target + d);
    settle(target);
  }
  $$("[data-anel]").forEach((b) => b.addEventListener("click", () => go(cur + +b.dataset.anel)));
  ring.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); go(cur + 1); items[cur].capa.focus({ preventScroll: true }); }
    if (e.key === "ArrowLeft") { e.preventDefault(); go(cur - 1); items[cur].capa.focus({ preventScroll: true }); }
  });
  // arrastar para girar
  let drag = null, dragEnd = 0;
  ring.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, v: rot.v, moved: false }; });
  addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 6) drag.moved = true;
    if (drag.moved) { rot.v = rot.target = drag.v - dx / (larg * 1.2); layout(rot.v); }
  });
  addEventListener("pointerup", () => {
    if (!drag) return;
    const moved = drag.moved; drag = null;
    if (!moved) return;
    dragEnd = performance.now();
    const k = Math.round(rot.v); rot.to(k); settle(k);
  });
  ring.addEventListener("click", (e) => { if (performance.now() - dragEnd < 80) e.stopPropagation(); }, true);
  addEventListener("pointercancel", () => { if (drag && drag.moved) { const k = Math.round(rot.v); rot.to(k); settle(k); } drag = null; });
  addEventListener("resize", () => { medir(); layout(rot.v); });
  medir(); layout(0); settle(0);
};

// ───────── Contato, gaveta e menu ─────────
// ───────── Materiais dos cases: o texto acompanha a imagem do carrossel ─────────
const ISCA_OQUE = ["Pesquisa de pautas e temas sociais em alta entre os estudantes", "Briefing da isca digital: público, tema e objetivo", "Redação completa do material e diretrizes de design para a equipe de criação", "Plano de divulgação inbound: redes, landing page, e\u2060-\u2060mail e WhatsApp", "Meta de geração de leads e acompanhamento dos resultados por campanha"];
const ISCA_COMO = "Defini o tema, escrevi o briefing e todo o texto, orientei a direção de arte e acompanhei os leads gerados.";
const ISCA_HAB = ["Inbound marketing", "Geração de leads", "Copywriting", "Nutrição de leads", "Pesquisa de pauta"];
const ISCA_FERR = ["RD Station", "Meta Ads", "Google Analytics 4", "WhatsApp"];
const FAZSOL = { r: "Fargo · campanha de verão", b: "Entender a campanha",
  oque: ["Concepção conceitual: o verão como estado de espírito da persona da marca, com a luz do sol que faz dentro dela", "Planejamento de cenários para uma diária inteira: piquenique, casa com piscina, grutas e praia", "Produção executiva do ensaio, da equipe às locações", "Casting e styling dos looks com as bolsas e os sapatos da coleção", "Pós-produção e tratamento das imagens no Photoshop"],
  porque: "A coleção pedia uma narrativa maior que o produto: o amor pelo verão e a leveza da persona da Fargo.",
  como: "Uma diária inteira por vários cenários. Dividi o styling e a produção com Lívia Costa, com pós-produção no Photoshop.",
  hab: ["Concepção criativa", "Planejamento de cenário", "Produção executiva", "Casting", "Styling"], ferr: ["Photoshop"] };
const OASIS = { r: "Vila Sol · moda praia", b: "Entender a campanha",
  oque: ["Concepção criativa a partir de uma pergunta: qual a sensação de um dia no paraíso?", "Planejamento e composição de cenário entre grutas, rochas, coqueiros e praia", "Produção do ensaio e styling dos looks da coleção", "Direção de acting das modelos durante as fotos", "Pós-produção das imagens no Photoshop"],
  porque: "A coleção precisava vender uma sensação, a de passar um dia no paraíso, para a cliente se imaginar ali com as peças.",
  como: "Concepção, produção e styling em dupla com Marianny Silva, com direção das modelos, composição de cenário e pós-produção no Photoshop.",
  hab: ["Concepção criativa", "Produção", "Styling", "Direção de modelos", "Composição de cenário"], ferr: ["Photoshop"] };
const MATERIAIS = {
  moda: [
    { ...FAZSOL, t: "Campanha Faz Sol Dentro de Mim", l: "O amor pelo verão e a leveza da persona da Fargo, com a luz do sol que faz dentro dela." },
    { ...FAZSOL, t: "Faz Sol Dentro de Mim · ensaio", l: "Uma diária inteira entre piquenique, casa com piscina, grutas e praia, com as bolsas e os sapatos da coleção." },
    { ...OASIS, t: "Campanha Oásis", l: "Qual a sensação de um dia no paraíso? Essa era a pergunta da campanha da coleção Oásis, da Vila Sol." },
    { ...OASIS, t: "Oásis · ensaio", l: "Concepção, produção, styling e direção das modelos entre rochas e praia." },
  ],
  csl: [
    { t: "Plano de Comunicação Digital\u00a0· documento e apresentação", l: "Do diagnóstico à execução, com cada estratégia apoiada em dados, e a versão em slides que apresentei aos gestores. Aprovado pela diretoria.", b: "Entender o plano",
      ctx: "Quando cheguei, quase tudo passava pelo Instagram, o conteúdo se resumia a cards de agenda, e os dados e a página de vendas recebiam pouca atenção.",
      oque: ["Diagnóstico com dados dos canais (GA4, Search Console e redes), entrevistas com a equipe e escuta com espectadores antes das sessões", "Três gargalos: dependência de um único canal, perda de público entre o interesse e a compra e nenhuma trilha de retorno para quem já foi", "6 objetivos e 17 resultados-chave em quatro anos, do alcance à conversão na Sympla, com canais próprios (WhatsApp, e-mail e site) e busca orgânica", "16 sprints trimestrais, cada um fechando com uma revisão", "Versão em slides em três partes: diagnóstico, decisão e execução"],
      porque: "A comunicação precisava de uma direção para quatro anos, menos dependente de um único canal e com dados para a curadoria decidir.",
      como: "Cruzei dados dos canais, do site e da bilheteria com pesquisa de mercado e escuta do público, e condensei os 14 capítulos em slides para a gestão.",
      hab: ["Pesquisa de mercado", "Análise de dados", "Planejamento estratégico", "OKRs", "Escrita estratégica", "Storytelling com dados", "Comunicação executiva"], ferr: ["Google Analytics 4", "Search Console", "Looker Studio", "Google Sheets", "Canva"] },
    { t: "Dashboard · Curva ABC de bilheteria", l: "Idealizei e construí sozinho este dashboard, que classifica os eventos por arrecadação e público e acompanha o funil de cada um. Os números por evento estão borrados por confidencialidade.", b: "Entender o dashboard",
      oque: ["Classificação dos eventos em classes A, B e C, por arrecadação e por público", "Funil de cada evento: views da campanha, cliques, sessões na página de venda, ingressos e comparecimento", "Diagnóstico automático que aponta onde a venda travou (alcance, conversão ou comparecimento) e sugere onde agir"],
      porque: "Para apoiar decisões de curadoria e gestão, e já foi usado pelos gestores.",
      como: "Montei a base de bilheteria e dos canais no Google Sheets e construí o dashboard com o Claude Code. Ele foi adotado no processo curatorial.",
      hab: ["Análise de dados", "Análise de receita", "Funil de vendas", "Taxa de conversão", "Visualização de dados"], ferr: ["Google Sheets", "Claude Code"] },
    { t: "Dashboard · OKRs 2027⁠–⁠2030", l: "Defini os OKRs a partir das metas do contrato de gestão, dos objetivos de bilheteria e do histórico do equipamento. O dashboard acompanha os 17 resultados-chave. Números borrados por confidencialidade.", b: "Entender o dashboard",
      oque: ["Visão geral dos 6 objetivos e dos 17 resultados-chave", "Atingimento de cada resultado-chave em relação ao marco do ano, com três níveis de meta: regular, boa e ótima", "Uma página por objetivo, com linha de base, realizado e o que falta para o marco"],
      porque: "Para o plano virar rotina de decisão, com uma revisão a cada sprint trimestral.",
      como: "Reuni os dados das redes, do site e da base própria numa série mensal no Google Sheets, com dicionário de métricas e validação, e criei o dashboard com o Claude Code.",
      hab: ["OKRs", "Análise de dados", "Visualização de dados"], ferr: ["Google Sheets", "Claude Code"] },
    { t: "Linha Editorial para os canais digitais", l: "O guia do que publicar, em que proporção e com que frequência. 40% da pauta passou a ser conteúdo de repertório.", b: "Entender o documento",
      oque: ["Estudo do histórico e dos resultados dos conteúdos anteriores", "Estudo do comportamento, dos desejos e das dúvidas da audiência", "Seis editorias, por objetivo e por resultado: Programação, Educativo, Curatorial, Interativo, Institucional e Informativo", "Calibragem do peso de cada editoria na pauta", "Frequência de publicações ao longo do mês"],
      porque: "Para a pauta não depender só da agenda e cada publicação ter um objetivo e um sinal claro de sucesso.",
      como: "Analisei o histórico de publicações e o que a audiência procurava. Escrevi parte dos posts e fiz o briefing dos demais.",
      hab: ["Planejamento editorial", "Análise de conteúdo", "Pesquisa de audiência"], ferr: ["Instagram", "Google Sheets", "ClickUp"] },
  ],
  ea: [
    { t: "E\u2060-\u2060book Estudos sobre Cinema", l: "Isca digital da campanha Férias com o EA, para atrair estudantes interessados em cinema.", b: "Entender o material",
      oque: ISCA_OQUE, porque: "Julho tem menos conversões. Um conteúdo útil mantém a plataforma relevante nas férias e traz leads qualificados.",
      como: ISCA_COMO, hab: ISCA_HAB, ferr: ISCA_FERR },
    { t: "E\u2060-\u2060book História da Moda", l: "Isca digital da campanha Férias com o EA sobre o que a moda diz da cultura e da história de um povo.", b: "Entender o material",
      oque: ISCA_OQUE, porque: "Um tema de repertório útil para a redação atrai um público interessado e mantém a base ativa nas férias.",
      como: ISCA_COMO, hab: ISCA_HAB, ferr: ISCA_FERR },
    { t: "Planner 30 dias de Redação", l: "Isca digital para o estudante organizar 30 dias de prática de redação antes do Enem.", b: "Entender o material",
      oque: ISCA_OQUE, porque: "A redação é o que mais preocupa o estudante. Um planner prático gera leads e mantém a base engajada até a prova.",
      como: ISCA_COMO, hab: ISCA_HAB, ferr: ISCA_FERR },
    { t: "Relatório anual de desempenho das redes", l: "Leitura anual das redes do Enem Action para orientar as decisões do ano seguinte.", b: "Entender o material",
      oque: ["Diretrizes de análise: métricas definidas por rede e comparação com o ano anterior", "Dados analisados: alcance, impressões, interações, seguidores e visualizações", "Leitura do contexto que explica picos e quedas: campanhas, orçamento e mudanças de estratégia", "Recomendações para o ano seguinte"],
      porque: "Mostra o que funcionou e onde investir conteúdo e verba para captar leads.",
      como: "Consolidei os dados das redes, comparei os períodos e transformei os números numa narrativa com recomendações para a gestão.",
      hab: ["Análise de dados", "Storytelling com dados", "Apresentação de resultados"], ferr: ["Instagram", "TikTok"] },
    { t: "Aulões ao vivo e grupos de WhatsApp", l: "Estratégia de retenção que idealizei: YouTube e WhatsApp, dois canais parados no Enem Action, trabalhando juntos para manter os estudantes por perto.", b: "Entender a estratégia",
      ctx: "No começo de 2025, vi nos dados que a retenção caía em períodos em que não esperávamos baixas. YouTube e WhatsApp não eram canais ativos da marca nem entravam nos planos da equipe.",
      oque: ["Análise de churn e de outros indicadores de retenção no Google Analytics 4 para localizar as quedas", "Os dois canais juntos: aulões ao vivo no YouTube como conteúdo de valor e grupos de WhatsApp como lugar de conversa", "Os aulões viravam assunto nos grupos, e os grupos ajudavam a escolher a ordem das disciplinas das lives", "Novidades e materiais em primeira mão como isca para entrar nos grupos", "Jornada desenhada no Funnelytics, do convite para o grupo até a aula ao vivo", "Pauta das lives e briefing das thumbnails para a equipe de design"],
      porque: "Reter custava menos: quem mantinha a conversa era a própria comunidade, e os aulões davam o assunto. As ações que idealizei continuaram depois da minha saída, no período mais forte de aquisição, de agosto a outubro.",
      como: "Analisei o churn no GA4, desenhei no Funnelytics a jornada entre os dois canais e acompanhei as lives no YouTube Studio.",
      hab: ["Growth marketing", "Estratégia de retenção", "Análise de churn", "Jornada do cliente", "Comunidade"], ferr: ["Google Analytics 4", "Funnelytics", "YouTube Studio", "WhatsApp"] },
  ],
  eventos: [
    { d: "Set 2026\u00a0· Feira das Profissões\u00a0· Colégio César Cals, Fortaleza", t: "Roda de conversa: O mercado e o profissional de comunicação", l: "Conversei com estudantes do ensino médio sobre carreira e o dia a dia da comunicação." },
    { d: "13 nov 2025\u00a0· Universidade Federal do Ceará", t: "Workshop Estratégias Digitais", l: "Para alunos de Publicidade e Jornalismo da UFC: segmentação, proposta de valor e como transformar dados em decisões." },
  ],
};
const initMateriais = () => {
  const dlg = $("#material");
  const atual = {};
  const preencher = (caso, i) => {
    const box = $(`[data-material-box="${caso}"]`), m = MATERIAIS[caso][i];
    if (!box || !m) return;
    atual[caso] = i;
    $(".material-t", box).textContent = m.t;
    $(".material-l", box).textContent = m.l;
    const n = $(".material-n", box); if (n) n.textContent = `${pad(i + 1)} / ${pad(MATERIAIS[caso].length)}`;
    const d = $(".evento-d", box); if (d) d.textContent = m.d;
    const b = $(".material-b", box); if (b) b.textContent = m.b;
    new Spring(0, { tension: 170, friction: 24 }, (v) => { box.style.opacity = v; box.style.transform = v >= 1 ? "" : `translate3d(0, ${(1 - v) * 8}px, 0)`; }).to(1);
  };
  Object.keys(MATERIAIS).forEach((caso) => {
    preencher(caso, 0);
    $(`[data-case="${caso}"]`)?.addEventListener("slide", (e) => preencher(caso, e.detail));
  });
  // Abre o pop-up de um material. Também é usado pela seção de cases (cases.js), via window.VINNI
  const abrir = (caso, i) => {
    const m = MATERIAIS[caso]?.[i]; if (!m) return;
    $(".mat-rotulo", dlg).textContent = m.r || (caso === "csl" ? "Cineteatro São Luiz" : "Enem Action\u00a0· YDUQS");
    $("#material-titulo").textContent = m.t;
    $(".mat-lead", dlg).textContent = m.l;
    $(".mat-ctx", dlg).textContent = m.ctx || ""; $(".mat-ctx", dlg).hidden = !m.ctx;
    $(".mat-oque", dlg).innerHTML = m.oque.map((x) => `<li>${x}</li>`).join("");
    $(".mat-porque", dlg).textContent = m.porque;
    $(".mat-como", dlg).textContent = m.como;
    $(".mat-hab", dlg).innerHTML = m.hab.map((x) => `<li>${x}</li>`).join("");
    $(".mat-ferr", dlg).innerHTML = m.ferr.map((x) => `<li data-tool="${TOOL_SLUG[x] || ""}">${x}</li>`).join("");
    $(".mat-ferr-t", dlg).hidden = !m.ferr.length;
    decorateTools(dlg);
    // no desktop, cada coluna ganha largura proporcional ao texto que leva, para as alturas ficarem parecidas
    const peso = partes.map((p) => Math.max(400, p.textContent.trim().length + $$(".chips li", p).length * 22));
    $(".mat-blocos", dlg).style.setProperty("--colunas", peso.map((w) => `minmax(0, ${w}fr)`).join(" "));
    abas[0].hidden = !m.ctx;
    aba(m.ctx ? 0 : 1);
    dlg.showModal(); lenis?.stop();
  };
  $$("[data-material]").forEach((btn) => btn.addEventListener("click", () => abrir(btn.dataset.material, atual[btn.dataset.material] || 0)));
  window.VINNI = { MATERIAIS, TOOL_SLUG, abrirMaterial: abrir };
  // no celular, as abas mostram uma parte por vez para o texto caber sem rolagem
  const abas = $$(".mat-abas button", dlg), partes = $$(".mat-blocos .passo", dlg);
  // cada aba aponta para uma parte (data-parte) e para o trecho dela que aparece (data-sub): Contexto e O quê dividem a primeira, Como e Recursos a terceira
  const aba = (k) => {
    abas.forEach((b, i) => b.setAttribute("aria-selected", i === k));
    partes.forEach((p, i) => p.classList.toggle("ativo", i === +abas[k].dataset.parte));
    dlg.dataset.sub = abas[k].dataset.sub;
  };
  abas.forEach((b, i) => b.addEventListener("click", () => aba(i)));
  $(".fechar", dlg).addEventListener("click", () => dlg.close());
  dlg.addEventListener("close", () => lenis?.start());
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
};

// ───────── Links protegidos contra robôs: endereços invertidos em base64, montados só na interação ─────────
const CONTATOS = {
  mail: "bW9jLmxpYW1nQGFyaWV4aWV0c3VpY2luaXYudGttOm90bGlhbQ==",
  email: "bW9jLmxpYW1nQGFyaWV4aWV0c3VpY2luaXYudGtt",
  tel: "MjI5MjIyNTg5NTg1NSs6bGV0",
  fone: "MjI5Mi0yMjU4OSApNTgo",
  wa: "MjI5MjIyNTg5NTg1NS9lbS5hdy8vOnNwdHRo",
  in: "dGttLXN1aWNpbml2L25pL21vYy5uaWRla25pbC53d3cvLzpzcHR0aA==",
  cv: "ZmRwLmFyaWV4aWV0LXN1aWNpbml2LW9sdWNpcnJ1Yy9zdGVzc2E=",
};
const revela = (k) => [...atob(CONTATOS[k])].reverse().join("");
const initLinks = () => {
  $$("[data-t]").forEach((el) => { el.textContent = revela(el.dataset.t); });
  $$("[data-k]").forEach((a) => {
    const arma = () => { if (!a.dataset.ok) { a.href = revela(a.dataset.k); a.dataset.ok = "1"; } };
    ["pointerenter", "focus", "touchstart", "click"].forEach((ev) => a.addEventListener(ev, arma, { passive: true }));
  });
};

// ───────── Esquema das automações: fios em SVG, pulsos que correm por eles e uma saída destacada por vez ─────────
const initFluxo = () => {
  const box = $(".fluxo");
  if (!box) return;
  const svg = $(".fluxo-svg", box), NS = "http://www.w3.org/2000/svg";
  $$("[data-icos]", box).forEach((s) => { s.innerHTML = s.dataset.icos.split(" ").map((k) => icon(k)).join(""); });
  const no = (k) => $(`[data-no="${k}"]`, box);
  const saidas = [0, 1, 2, 3].map((i) => no(`s${i}`));
  const ligacoes = [["origem", "hub"], ...saidas.map((_, i) => ["hub", `s${i}`])];
  // fio entre dois blocos: na horizontal quando estão lado a lado, na vertical quando um está abaixo do outro
  const fio = (a, b) => {
    const base = box.getBoundingClientRect(), ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
    // celular: da central, um trilho desce pela esquerda e entra em cada saída
    const estreito = getComputedStyle(box).gridTemplateColumns.trim().split(/\s+/).length === 1; // o CSS empilhou os blocos
    if (estreito && b.closest(".fluxo-saidas")) {
      const x = ra.left + 12 - base.left, y1 = ra.bottom - base.top, y2 = rb.top + rb.height / 2 - base.top, x2 = rb.left - base.left;
      return `M${x},${y1} L${x},${y2 - 10} Q${x},${y2} ${x + 10},${y2} L${x2},${y2}`;
    }
    if (estreito) {
      const x1 = ra.left + ra.width / 2 - base.left, y1 = ra.bottom - base.top, x2 = rb.left + rb.width / 2 - base.left, y2 = rb.top - base.top, m = (y2 - y1) / 2;
      return `M${x1},${y1} C${x1},${y1 + m} ${x2},${y2 - m} ${x2},${y2}`;
    }
    const x1 = ra.right - base.left, y1 = ra.top + ra.height / 2 - base.top, x2 = rb.left - base.left, y2 = rb.top + rb.height / 2 - base.top, m = (x2 - x1) / 2;
    return `M${x1},${y1} C${x1 + m},${y1} ${x2 - m},${y2} ${x2},${y2}`;
  };
  let paths = [], halo = null, ponto = null;
  const desenha = () => {
    svg.innerHTML = "";
    paths = ligacoes.map(([a, b]) => {
      const p = document.createElementNS(NS, "path");
      p.setAttribute("d", fio(no(a), no(b))); p.setAttribute("class", "fio");
      svg.appendChild(p);
      return p;
    });
    if (reduced) return;
    [halo, ponto] = [["pulso-halo", 7], ["pulso", 3]].map(([cls, r]) => {
      const c = document.createElementNS(NS, "circle");
      c.setAttribute("r", r); c.setAttribute("class", cls); c.style.opacity = "0";
      svg.appendChild(c);
      return c;
    });
  };
  // um pulso sai do ClickUp, chega à central e segue por um dos quatro fios, um de cada vez;
  // a saída que recebe o pulso acende junto com o fio, e ao passar o mouse a escolhida fica acesa
  const PASSO = 1.2, CICLO = PASSO * (1 + saidas.length);
  const ease = (u) => (u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2);
  let fixo = -1, atual = -2, t0 = performance.now();
  const acende = (k) => {
    if (k === atual) return; atual = k;
    saidas.forEach((s, i) => s.classList.toggle("ativo", i === k));
    paths.forEach((p, i) => p.classList.toggle("ativo", i === 0 ? k >= 0 : i - 1 === k));
  };
  saidas.forEach((s, i) => {
    s.addEventListener("pointerenter", () => { fixo = i; });
    s.addEventListener("pointerleave", () => { fixo = -1; });
  });
  vigiar(box);
  subscribe((now) => {
    if (!perto.has(box)) return;
    const r = box.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    if (reduced) return acende(fixo);
    const t = ((now - t0) / 1000) % CICLO, seg = Math.floor(t / PASSO), u = (t - seg * PASSO) / PASSO;
    const p = paths[seg];
    if (p && ponto) {
      const pt = p.getPointAtLength(ease(u) * p.getTotalLength());
      const op = String(Math.min(1, u * 8, (1 - u) * 6));
      for (const c of [halo, ponto]) { c.setAttribute("cx", pt.x); c.setAttribute("cy", pt.y); c.style.opacity = op; }
    }
    acende(fixo >= 0 ? fixo : seg === 0 ? (atual >= 0 ? atual : -1) : seg - 1);
    const hub = no("hub"), ig = seg === 0 ? Math.max(0, (u - .7) / .3) : Math.max(0, 1 - u * 2.2);
    hub.style.setProperty("--ig", ig.toFixed(3));
  });
  desenha();
  new ResizeObserver(() => { desenha(); atual = -2; }).observe(box);
};

const initMisc = () => {
  $$("[data-curriculo]").forEach((a) => a.addEventListener("click", (e) => { if (a.getAttribute("href") === "#") { e.preventDefault(); scrollTo($("#contato")); } }));
  const move = $(".contato-foto-move"), sec = $("#contato");
  vigiar(sec);
  subscribe(() => { if (!perto.has(sec)) return; const r = sec.getBoundingClientRect(); if (r.top > innerHeight || r.bottom < 0) return; const p = clamp01((innerHeight - r.top) / (r.height || 1)); move.style.transform = `translate3d(0, ${(1 - p) * 60}px, 0)`; }, () => 10);
  const sheet = $(".sheet"), close = $(".sheet-close"), items = $$("li", sheet);
  const open = () => { sheet.classList.add("open"); lenis?.stop(); document.documentElement.style.overflow = "hidden"; close.focus(); items.forEach((li, i) => new Spring(0, { tension: 170, friction: 24 }, (v) => { li.style.opacity = v; li.style.transform = `translateY(${(1 - v) * 0.75}rem)`; }).to(1, 120 + i * 55)); };
  const shut = () => { sheet.classList.remove("open"); lenis?.start(); document.documentElement.style.overflow = ""; };
  $(".burger").addEventListener("click", open); close.addEventListener("click", shut);
  $$("[data-fecha]", sheet).forEach((a) => a.addEventListener("click", shut));
  addEventListener("keydown", (e) => { if (e.key === "Escape" && sheet.classList.contains("open")) shut(); });
};

// ───────── Rodapé ─────────
const initFooter = () => { $(".hwf-up").addEventListener("click", () => scrollTo(0)); };

function banner(url) {
  const b = document.createElement("div"); b.setAttribute("role", "alert");
  b.style.cssText = "position:fixed;left:16px;right:16px;bottom:16px;z-index:70;padding:12px 16px;border-radius:12px;background:#D9472B;color:#F2EEE8;font:500 13px Manrope,sans-serif";
  b.textContent = `Não foi possível carregar: ${url}`; document.body.appendChild(b);
}
$$("img").forEach((img) => img.addEventListener("error", () => banner(img.getAttribute("src")), { once: true }));

// Marcas onde trabalhei: a faixa gira só depois de entrar na tela
const initMarcas = () => {
  const m = $(".marcas"); if (!m) return;
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { m.classList.add("rodando"); o.disconnect(); } }, { threshold: 0.6 }).observe(m);
};

decorateTools();
initTimeline();
initMarcas();
initReveals();
initStack();
initSeams();
$$("[data-slider]:not([data-slider='carrossel'])").forEach(makeSlider);
initCarousels();
initFaz();
initMateriais();
initLinks();
initFluxo();
initMisc();
initFooter();
initHero();
