// O céu da página (fundo infinito): um fundo só, do Sobre ao Contato, desenhado atrás de todas as seções.
// As cores mudam em trechos longos medidos a partir das divisas e as luzes ficam metade numa seção, metade na outra.
const main = document.querySelector("main");
const inicio = document.querySelector(".layer-last");
if (main && inicio) {
  const ceu = document.createElement("div");
  ceu.className = "ceu";
  ceu.setAttribute("aria-hidden", "true");
  ceu.innerHTML = '<i class="ceu-medida"></i><div class="ceu-cor"></div><div class="ceu-luzes"></div>';
  main.prepend(ceu);
  const cor = ceu.querySelector(".ceu-cor"), luzes = ceu.querySelector(".ceu-luzes"), medida = ceu.querySelector(".ceu-medida");

  const N = "#0E0C13", V = "#F2EEE8";
  // Névoa ↔ Noite em degradê direto (sem roxo), os mesmos passos de antes
  const DIRETA = [[0, V], [.14, "#E4E0DB"], [.3, "#BDB9B6"], [.47, "#86828A"], [.64, "#4E4A55"], [.8, "#26232C"], [.91, "#16141C"], [1, N]];
  const sol = (a) => `radial-gradient(closest-side, rgb(255 181 71 / ${a * .8}), rgb(255 122 26 / ${a * .7}) 18%, rgb(255 122 26 / ${a * .38}) 38%, rgb(217 71 43 / ${a * .16}) 60%, rgb(217 71 43 / ${a * .05}) 80%, transparent)`;
  const nevoa = (rgb, a) => `radial-gradient(closest-side, rgb(${rgb} / ${a}), rgb(${rgb} / ${a * .55}) 30%, rgb(${rgb} / ${a * .2}) 60%, rgb(${rgb} / ${a * .05}) 82%, transparent)`;
  const aneis = (rgb) => `repeating-radial-gradient(circle, transparent 0 71px, rgb(${rgb} / .12) 71px 72px)`;

  let assinatura = "";
  function montar() {
    const el = (s) => document.querySelector(s);
    const secs = { sobre: "#sobre", marcas: ".marcas", janela: ".marcas-janela", traj: "#trajetoria", cases: "#cases", videos: "#videos",
      stories: "#stories", depo: "#depoimentos", workshop: "#workshop", form: "#formacao", contato: "#contato" };
    const base = main.getBoundingClientRect().top + scrollY;
    const r = {};
    for (const [k, s] of Object.entries(secs)) {
      const e = el(s); if (!e) return;
      const b = e.getBoundingClientRect(); r[k] = { t: b.top + scrollY - base, b: b.bottom + scrollY - base };
    }
    const T0 = inicio.getBoundingClientRect().top + scrollY - base;
    // a altura vem do conteúdo de main (offsetHeight); scrollHeight contava o próprio céu, que então nunca encolhia
    // e deixava a página rolando depois do rodapé
    const W = main.clientWidth, H = Math.ceil(main.offsetHeight - T0);
    const L = medida.offsetHeight || 200;
    const sig = [W, H, L, ...Object.values(r).map((v) => Math.round(v.t))].join(",");
    if (sig === assinatura) return;
    assinatura = sig;
    ceu.style.top = `${T0}px`; ceu.style.height = `${H}px`;
    const y = (v) => v - T0; // coordenadas dentro do céu
    const T = (k) => y(r[k].t), B = (k) => y(r[k].b);

    /* 1 · as cores */
    const p = [];
    const add = (yy, c) => p.push([Math.max(0, Math.min(H, yy)), c]);
    const direta = (a, b, sobe) => DIRETA.forEach(([f, c], i) => add(a + (b - a) * f, sobe ? DIRETA[DIRETA.length - 1 - i][1] : c));
    add(0, N);
    // o amanhecer atrás das marcas: horizonte na altura dos adesivos, Névoa no começo da Trajetória
    const yh = (T("janela") + B("janela")) / 2, fimM = B("marcas") + L * .55 * .58; // a cauda da Trajetória: .58 × --pe (--pe = .55 × --lado)
    add(T("marcas"), N); add(T("marcas") + (yh - T("marcas")) * .62, "#1A1A38"); add(yh, "#2E3566");
    add(yh + (fimM - yh) * .4, "#5E4A92"); add(yh + (fimM - yh) * .74, "#B9ABD0"); add(fimM, V);
    // Trajetória → O que eu faço: passagem curta, do tamanho de --pe (.55 × --lado)
    direta(B("traj") - L * .55, B("traj") + L * .55);
    // a noite não é chapada: a luz que nasce embaixo dos cases e as névoas que passam entre os vídeos
    add(B("cases") - 2 * L, N); add(B("cases"), "#1B1834"); add(B("cases") + 1.5 * L, "#120F21"); add(B("cases") + 3 * L, N);
    add(T("videos"), "#121530"); add(T("stories"), "#15122A");
    // amanhecer antes dos depoimentos, anoitecer depois
    const td = T("depo"), bd = B("depo");
    add(td - L, N); add(td - L * .45, "#1E1F40"); add(td, "#2E3566"); add(td + L * .3, "#6A4C9C"); add(td + L * .64, "#B9ABD0"); add(td + L, V);
    add(bd - L, V); add(bd - L * .64, "#B9ABD0"); add(bd - L * .3, "#6A4C9C"); add(bd, "#2E3566"); add(bd + L * .45, "#1E1F40"); add(bd + L, N);
    add(T("workshop"), "#13101F");
    direta(T("form") - L, T("form") + L, true);
    direta(B("form") - L, B("form") + L);
    add(H, N);
    p.sort((a, b) => a[0] - b[0]);
    cor.style.background = `linear-gradient(to bottom, ${p.map(([v, c]) => `${c} ${Math.round(v)}px`).join(", ")})`;

    /* 2 · as luzes que cruzam as divisas (x em fração da largura) */
    const div = (x, yy, w, h, bg, extra = "") => `<div style="left:${Math.round(x - w / 2)}px;top:${Math.round(yy - h / 2)}px;width:${Math.round(w)}px;height:${Math.round(h)}px;background:${bg};${extra}"></div>`;
    const D = Math.max(640, Math.min(1700, W * 1.18)), ax = W * .74, ay = T("form"), hc = B("cases") - T("cases");
    luzes.innerHTML = [
      div(W * .5, yh, W * .92, L * 1.98, sol(.44)),
      // o inventário dentro do céu: hora azul em cima à esquerda, crepúsculo atrás do palco e o sol baixo à direita
      div(W * .16, T("cases") + hc * .3, W * .95, hc * .9, nevoa("46 53 102", .55)),
      div(W * .62, T("cases") + hc * .58, W * 1.25, hc * 1.05, nevoa("106 76 156", .3)),
      div(W * .82, T("cases") + hc * .86, W * .95, hc * .85, sol(.3)),
      div(W * .6, B("cases"), W * 1.5, L * 6, nevoa("106 76 156", .26)),
      div(W * .6, B("cases"), W * 1.2, L * 4.3, sol(.34)),
      div(W * .14, T("videos"), W * .85, L * 3.9, nevoa("46 53 102", .7)),
      div(W * .88, T("stories"), W * .78, L * 3.7, nevoa("106 76 156", .38)),
      // a Aurora dos depoimentos: some no amanhecer em cima e as fitas descem para o anoitecer embaixo
      `<div style="left:0;top:${Math.round(td)}px;width:${W}px;height:${Math.round(bd - td)}px;background:url(assets/marca/aurora_mare_16x9.jpg) center bottom / cover no-repeat;-webkit-mask:linear-gradient(transparent ${L * .6}px, #000 ${L * 1.1}px, #000 calc(100% - ${L * 1.1}px), transparent calc(100% - ${L * .6}px));mask:linear-gradient(transparent ${L * .6}px, #000 ${L * 1.1}px, #000 calc(100% - ${L * 1.1}px), transparent calc(100% - ${L * .6}px))"></div>`,
      div(W * .24, td, W * .76, L * 1.7, sol(.36)),
      div(W * .7, bd, W * .76, L * 1.7, sol(.32)),
      div(W * .9, T("workshop"), W * .87, L * 4.5, nevoa("106 76 156", .32)),
      div(W * .86, T("workshop"), W * .42, L * 2.1, sol(.12)),
      // os anéis do manual nascem na divisa Workshops → Formação: Névoa sobre o escuro, Noite sobre o claro
      `<div style="left:${Math.round(ax - D / 2)}px;top:${Math.round(ay - D / 2)}px;width:${Math.round(D)}px;height:${Math.round(D / 2)}px;overflow:hidden"><div class="ceu-aneis" style="width:${Math.round(D)}px;height:${Math.round(D)}px;background:${aneis("242 238 232")}"></div></div>`,
      div(W * .62, B("contato") + (B("contato") - T("contato")) * .18, W * 2.4, (B("contato") - T("contato")) * 1.9,
        "radial-gradient(closest-side, #FFB547 0%, #FF7A1A 15%, #D9472B 28%, rgb(106 76 156 / .9) 41%, #2E3566 54%, rgb(14 12 19 / .6) 70%, rgb(14 12 19 / 0) 80%)"),
      `<div style="left:${Math.round(ax - D / 2)}px;top:${Math.round(ay)}px;width:${Math.round(D)}px;height:${Math.round(D / 2)}px;overflow:hidden"><div class="ceu-aneis" style="top:${-Math.round(D / 2)}px;width:${Math.round(D)}px;height:${Math.round(D)}px;background:${aneis("14 12 19")}"></div></div>`
    ].join("");

  }

  // a borda escura do Sobre acende conforme ele sobe sobre a abertura (no topo da página ela fica apagada)
  let quadro = 0;
  const borda = () => { quadro = 0; inicio.style.setProperty("--borda", Math.min(1, Math.max(0, scrollY / (innerHeight * .3))).toFixed(3)); };
  addEventListener("scroll", () => { if (!quadro) quadro = requestAnimationFrame(borda); }, { passive: true });
  borda();
  let pedido = 0;
  const agenda = () => { cancelAnimationFrame(pedido); pedido = requestAnimationFrame(montar); };
  new ResizeObserver(agenda).observe(document.body);
  addEventListener("load", agenda);
  document.fonts?.ready.then(agenda);
  montar();
}
