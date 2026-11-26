// Vídeos do portfólio: carregam só perto da tela, tocam sem som quando visíveis e pausam ao sair.
// O arquivo só é pedido quando a seção se aproxima (preload="none" até lá), para não pesar no carregamento da página.
const reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;

const montarTela = (tela) => {
  const video = tela.querySelector("video"), som = tela.querySelector(".tela-som");
  let perto = false, visivel = false, pausadoPeloUsuario = reduzido;
  const carregar = () => { if (!video.src && video.dataset.src) { video.src = video.dataset.src; video.preload = "auto"; } };
  const marcar = () => tela.classList.toggle("pausado", video.paused);
  const tocar = () => { carregar(); const p = video.play(); if (p) p.catch(() => marcar()); };
  const decidir = () => { if (visivel && !pausadoPeloUsuario) tocar(); else if (!video.paused) video.pause(); };
  video.addEventListener("play", marcar); video.addEventListener("pause", marcar); marcar();
  tela.addEventListener("click", (e) => {
    if (e.target.closest(".tela-som")) return;
    if (video.paused) { pausadoPeloUsuario = false; tocar(); } else { pausadoPeloUsuario = true; video.pause(); }
  });
  som?.addEventListener("click", () => {
    video.muted = !video.muted; som.setAttribute("aria-pressed", String(!video.muted));
    som.setAttribute("aria-label", video.muted ? "Ativar som" : "Desativar som");
    if (!video.muted) { pausadoPeloUsuario = false; tocar(); }
  });
  new IntersectionObserver(([e]) => { perto = e.isIntersecting; if (perto) carregar(); }, { rootMargin: "400px 0px" }).observe(tela);
  new IntersectionObserver(([e]) => { visivel = e.isIntersecting; decidir(); }, { threshold: .4 }).observe(tela);
  return {
    video,
    trocar(src, poster, comSom, rotulo) {
      video.pause(); video.muted = true;
      if (som) { som.hidden = !comSom; som.setAttribute("aria-pressed", "false"); som.setAttribute("aria-label", "Ativar som"); }
      video.poster = poster; video.dataset.src = src; video.setAttribute("aria-label", rotulo);
      video.removeAttribute("src"); video.load();
      // trocar de faixa é uma escolha de quem está vendo: o vídeo novo toca, mesmo com movimento reduzido
      pausadoPeloUsuario = false;
      if (perto) carregar();
      if (visivel) tocar(); else marcar();
    },
  };
};

// Ilha de edição: o player à esquerda; à direita, os detalhes do vídeo e a trilha de capas de todos eles
const ilha = document.querySelector(".ilha");
if (ilha) {
  const player = montarTela(ilha.querySelector(".tela"));
  const faixas = [...ilha.querySelectorAll(".faixa")], lista = ilha.querySelector(".faixas");
  const det = ilha.querySelector(".faixa-detalhe"), detTrilha = det.querySelector(".trilha");
  let atual = 0, raf = 0, parte = 0;
  const partes = (f) => f.dataset.video.split("|"), capas = (f) => f.dataset.capa.split("|");
  const tela = ilha.querySelector(".tela");
  // cada faixa ganha a capa do vídeo (só baixa perto da tela) e uma barra fina de progresso
  faixas.forEach((f) => {
    const capa = document.createElement("span"); capa.className = "faixa-capa";
    capa.innerHTML = `<img src="${capas(f)[0]}" alt="" loading="lazy" decoding="async"><i class="faixa-barra"></i>`;
    capa.append(f.querySelector(".faixa-id"), f.querySelector(".faixa-play")); f.prepend(capa);
  });
  const marcarProgresso = (p) => { detTrilha.style.setProperty("--p", p); faixas[atual].style.setProperty("--p", p); };
  const progresso = () => {
    const v = player.video, n = partes(faixas[atual]).length;
    if (v.duration) marcarProgresso(((parte + v.currentTime / v.duration) / n).toFixed(4));
    raf = v.paused ? 0 : requestAnimationFrame(progresso);
  };
  player.video.addEventListener("play", () => { if (!raf) raf = requestAnimationFrame(progresso); });
  player.video.addEventListener("seeked", progresso);
  const detalhar = (f) => {
    det.querySelector(".faixa-meta").innerHTML = f.querySelector(".faixa-meta").innerHTML;
    det.querySelector(".faixa-titulo").textContent = f.querySelector("h3").textContent;
    det.querySelector(".chips").innerHTML = f.querySelector(".chips").innerHTML;
  };
  // traz a capa escolhida para dentro da trilha, sem mexer na rolagem da página
  const mostrarNaTrilha = (f) => {
    const l = lista.getBoundingClientRect(), r = f.getBoundingClientRect();
    if (r.left < l.left || r.right > l.right) lista.scrollBy({ left: r.left - l.left - 2, behavior: reduzido ? "auto" : "smooth" });
  };
  const escolher = (i, foco) => {
    faixas[atual].classList.remove("ativa"); faixas[atual].querySelector(".faixa-btn").setAttribute("aria-pressed", "false");
    marcarProgresso(0); faixas[atual].style.removeProperty("--p");
    atual = (i + faixas.length) % faixas.length;
    const f = faixas[atual], b = f.querySelector(".faixa-btn");
    f.classList.add("ativa"); b.setAttribute("aria-pressed", "true");
    detalhar(f); mostrarNaTrilha(f);
    parte = 0; tocarParte(f);
    if (foco) b.focus();
  };
  function tocarParte(f) {
    tela.classList.toggle("contido", f.dataset.encaixe === "contain");
    const t = f.querySelector("h3").textContent, n = partes(f).length;
    player.trocar(partes(f)[parte], capas(f)[parte] || capas(f)[0], f.dataset.som !== "0", n > 1 ? `${t}, parte ${parte + 1} de ${n}` : t);
  }
  detalhar(faixas[0]);
  // setas da trilha: andam três capas por vez e apagam nas pontas
  const setas = [...ilha.querySelectorAll("[data-rolar]")];
  const atualizarSetas = () => {
    const fim = lista.scrollWidth - lista.clientWidth - 2;
    setas.forEach((s) => (s.disabled = +s.dataset.rolar < 0 ? lista.scrollLeft <= 2 : lista.scrollLeft >= fim));
  };
  setas.forEach((s) => s.addEventListener("click", () => lista.scrollBy({ left: +s.dataset.rolar * (faixas[0].offsetWidth + 12) * 3, behavior: reduzido ? "auto" : "smooth" })));
  lista.addEventListener("scroll", atualizarSetas, { passive: true });
  addEventListener("resize", atualizarSetas); atualizarSetas();
  // no celular o player fica acima: ao escolher uma capa, ele volta para a tela
  const palco = ilha.querySelector(".ilha-palco"), empilhado = matchMedia("(max-width: 1100px)");
  faixas.forEach((f, i) => f.querySelector(".faixa-btn").addEventListener("click", () => {
    if (i === atual) return;
    escolher(i);
    if (empilhado.matches && palco.getBoundingClientRect().bottom < innerHeight * .35) palco.scrollIntoView({ behavior: reduzido ? "auto" : "smooth", block: "center" });
  }));
  // ao terminar, segue para a próxima parte ou para o próximo vídeo, como uma linha do tempo
  player.video.addEventListener("ended", () => {
    if (parte < partes(faixas[atual]).length - 1) { parte += 1; tocarParte(faixas[atual]); }
    else escolher(atual + 1);
  });
}

// Apresentações: o vídeo do relatório entra no mosaico com o mesmo comportamento
document.querySelectorAll(".mosaico .tela").forEach(montarTela);
