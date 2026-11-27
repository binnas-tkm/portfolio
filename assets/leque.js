// Stories: um leque de telas por marca. Cinco lugares fixos, cada um com a sua altura e inclinação; as telas giram por eles.
// lugar no leque → [altura, inclinação, escala]
const LUGAR = { "-2": [34, -7, .9], "-1": [-16, 5, .95], 0: [6, -2, 1.04], 1: [-24, 6, .95], 2: [28, -5, .9] };
const dois = (v) => String(v).padStart(2, "0");

document.querySelectorAll(".leque").forEach((leque) => {
  const cartas = [...leque.querySelectorAll(".leque-carta")], n = cartas.length;
  const numero = leque.querySelector(".leque-n");
  const anterior = new Map();
  let atual = 0, perto = false;
  // as telas só são pedidas quando o leque chega perto da tela (antes, todas baixavam na abertura da página)
  new IntersectionObserver((es, o) => { if (es.some((e) => e.isIntersecting)) { perto = true; o.disconnect(); desenhar(); } }, { rootMargin: "100% 0px" }).observe(leque);
  const lugar = (i) => { let k = (((i - atual) % n) + n) % n; if (k > n / 2) k -= n; return k; };

  function desenhar() {
    cartas.forEach((c, i) => {
      const k = lugar(i);
      const fora = Math.abs(k) > 2, kv = fora ? Math.sign(k) * 3 : k;
      const [y, r, s] = LUGAR[k] || [0, 0, .85];
      // uma tela escondida que troca de lado não atravessa o leque: muda de lugar sem transição
      const antes = anterior.get(c);
      if (antes !== undefined && Math.sign(antes) !== Math.sign(kv) && Math.abs(antes) === 3 && Math.abs(kv) === 3) {
        c.style.transition = "none"; requestAnimationFrame(() => requestAnimationFrame(() => { c.style.transition = ""; }));
      }
      anterior.set(c, kv);
      c.style.setProperty("--k", kv); c.style.setProperty("--y", `${y}px`); c.style.setProperty("--r", `${r}deg`); c.style.setProperty("--s", s);
      c.style.zIndex = 10 - Math.min(Math.abs(k), 9);
      c.classList.toggle("fora", fora);
      c.classList.toggle("ativa", k === 0);
      c.setAttribute("aria-hidden", k === 0 ? "false" : "true");
      if (perto && Math.abs(k) <= 3) c.querySelector("img").loading = "eager";
    });
    numero.textContent = `${dois(atual + 1)} / ${dois(n)} · ${cartas[atual].dataset.leg}`;
  }
  const ir = (d) => { atual = (((atual + d) % n) + n) % n; desenhar(); };

  leque.querySelector(".seta.prev").addEventListener("click", () => ir(-1));
  leque.querySelector(".seta.next").addEventListener("click", () => ir(1));
  leque.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") { e.preventDefault(); ir(-1); }
    if (e.key === "ArrowRight") { e.preventDefault(); ir(1); }
  });
  // clique numa tela do lado traz ela para a frente; arrasto para o lado gira o leque
  const lista = leque.querySelector(".leque-cartas");
  let x0 = null, arrastou = false;
  lista.addEventListener("pointerdown", (e) => { x0 = e.clientX; arrastou = false; });
  lista.addEventListener("pointerup", (e) => {
    if (x0 === null) return;
    const dx = e.clientX - x0; x0 = null;
    if (Math.abs(dx) > 40) { arrastou = true; ir(dx < 0 ? 1 : -1); }
  });
  lista.addEventListener("pointercancel", () => { x0 = null; });
  cartas.forEach((c, i) => c.addEventListener("click", () => {
    if (arrastou || i === atual) return;
    ir(lugar(i));
  }));
  desenhar();
});
