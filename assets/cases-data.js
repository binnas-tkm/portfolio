// Dados da seção Cases (inventário). Os textos de cada material (o quê, por quê, como, habilidades e
// ferramentas) continuam em app.js, em MATERIAIS; aqui ficam só os campos do inventário.
// `caso` e `idx` apontam para MATERIAIS[caso][idx].
//
// Ordem: primeiro os cases de dados, funil e retenção.
// `nivel` (Impacto, 1–6): 6, já orienta decisões e tem resultado medido; 5, muda a direção de um canal ou de anos de trabalho;
// 4, orienta a rotina da equipe; 3, uma entrega dentro de uma campanha ou de um ciclo.
// `atributos` (0–100): o peso de cada competência no projeto, do maior para o menor.

const CSL = { caso: "csl", meta: "Cineteatro São Luiz · Marketing digital", loot: ["assets/modelos/loot-gema.glb", "assets/modelos/loot-cubo.glb"] };
const EA = { caso: "ea", meta: "Enem Action · Analista de marketing digital", loot: ["assets/modelos/loot-moeda.glb", "assets/modelos/loot-gema.glb"] };
const MODA = { caso: "moda", loot: ["assets/modelos/loot-cubo.glb", "assets/modelos/loot-moeda.glb"] };

const OKR = [
  { label: "Resultados-chave", valor: "17", fonte: "Plano 2027–2030, em 6 objetivos" },
  { label: "Sprints", valor: "16", fonte: "trimestrais, com revisão ao fim de cada um" },
];
const LEADS = [{ label: "Leads", valor: "44,5%", fonte: "dos leads do grupo YDUQS em 2024 vieram do Enem Action, pelo conjunto das campanhas da marca" }];

export const PROJECTS = [
  { ...CSL, idx: 1, data: "ago/2026", tipo: "dashboard", acento: "funil e receita por evento", nivel: 6,
    atributos: [["Dados", 95], ["Funil e receita", 90], ["Automação e Inteligência Artificial", 75], ["Estratégia", 70]],
    resultados: [
      { label: "Arrecadação", valor: "80,5%", fonte: "de 2026 concentrada em 20% dos eventos" },
      { label: "Conversão", valor: "26%", fonte: "de visita para ingresso vendido, em 56 eventos" },
    ], thumb: "assets/capas/dash-curva-abc.webp", model: "assets/modelos/dash-curva-abc.glb",
    orbita: { raio: "400%", fov: "30deg", inclinacao: "3deg" }, luz: { y: -2, escala: 1.1 } },
  { ...EA, idx: 4, data: "2025", tipo: "retenção", acento: "retenção com comunidade", nivel: 5,
    atributos: [["Retenção", 95], ["Comunidade", 90], ["Estratégia", 85], ["Dados", 75]],
    links: [{ nome: "Aulão de Matemática", url: "https://www.youtube.com/live/VuFeMj9F-JM" }, { nome: "Aulão de Redação", url: "https://www.youtube.com/live/aQhSo4e1vZA" }],
    resultados: [], thumb: "assets/capas/auloes-ea.webp", model: "assets/modelos/auloes-ea.glb?v=2",
    thumb2: "assets/capas/whatsapp-grupo-1.webp", thumb3: "assets/capas/whatsapp-grupo-2.webp", legenda2: "grupo de WhatsApp", legenda3: "grupo de WhatsApp",
    orbita: { raio: "400%", fov: "30deg", inclinacao: "-2deg" }, luz: { y: 0, escala: 1.06 } },
  { ...CSL, idx: 0, data: "set/2026", tipo: "plano", acento: "do diagnóstico à apresentação", nivel: 5,
    atributos: [["Estratégia", 95], ["Dados", 85], ["Métricas e OKRs", 80], ["Conteúdo", 55]],
    resultados: OKR, thumb: "assets/capas/plano-doc.webp", thumb2: "assets/capas/plano-apresentacao.webp", legenda2: "apresentação",
    model: "assets/modelos/plano-comunicacao.glb",
    orbita: { raio: "400%", fov: "30deg", inclinacao: "-3deg" }, luz: { y: 0, escala: 1.1 } },
  { ...CSL, idx: 2, data: "set/2026", tipo: "dashboard", acento: "o plano como rotina de decisão", nivel: 4,
    atributos: [["Métricas e OKRs", 95], ["Dados", 90], ["Automação e Inteligência Artificial", 75], ["Estratégia", 70]],
    resultados: OKR, thumb: "assets/capas/dash-okrs.webp", model: "assets/modelos/dash-okrs.glb",
    orbita: { raio: "400%", fov: "30deg", inclinacao: "-3deg" }, luz: { y: 1, escala: 1.06 } },
  { ...EA, idx: 0, vertical: true, data: "jul/2023", tipo: "e-book", acento: "férias com o EA", nivel: 3,
    atributos: [["Conteúdo", 90], ["Geração de leads", 85], ["Pesquisa", 75], ["Dados", 45]],
    resultados: LEADS, thumb: "assets/capas/ebook-cinema.webp", model: "assets/modelos/ebook-cinema.glb",
    orbita: { raio: "380%", fov: "30deg", inclinacao: "-5deg" }, luz: { y: 0, escala: 1.07 } },
  { ...EA, idx: 1, vertical: true, data: "jul/2023", tipo: "e-book", acento: "repertório que vira lead", nivel: 3,
    atributos: [["Conteúdo", 90], ["Geração de leads", 80], ["Pesquisa", 80], ["Dados", 45]],
    resultados: LEADS, thumb: "assets/capas/ebook-moda.webp", model: "assets/modelos/ebook-moda.glb",
    orbita: { raio: "380%", fov: "30deg", inclinacao: "4deg" }, luz: { y: 2, escala: 1.05 } },
  { ...EA, idx: 2, data: "set/2023", tipo: "planner", acento: "30 dias até a prova", nivel: 3,
    atributos: [["Geração de leads", 85], ["Conteúdo", 80], ["Estratégia", 65], ["Dados", 45]],
    resultados: LEADS, thumb: "assets/capas/planner-redacao.webp", model: "assets/modelos/planner-redacao.glb",
    orbita: { raio: "400%", fov: "30deg", inclinacao: "-3deg" }, luz: { y: -1, escala: 1.09 } },
  { ...EA, idx: 3, data: "jun/2025", tipo: "relatório", acento: "o ano das redes em decisões", nivel: 3,
    atributos: [["Dados", 95], ["Storytelling", 80], ["Estratégia", 70], ["Conteúdo", 40]],
    resultados: [], thumb: "assets/capas/relatorio-2025.webp", model: "assets/modelos/relatorio-2025.glb",
    orbita: { raio: "400%", fov: "30deg", inclinacao: "2deg" }, luz: { y: 1, escala: 1.06 } },
  { ...CSL, idx: 3, data: "set/2025", tipo: "guia", acento: "40% da pauta em repertório", nivel: 4,
    atributos: [["Conteúdo", 95], ["Estratégia", 85], ["Pesquisa", 70], ["Dados", 60]],
    resultados: [{ label: "Repertório", valor: "40%", fonte: "da pauta, com as seis editorias" }],
    thumb: "assets/capas/linha-editorial.webp", model: "assets/modelos/linha-editorial.glb",
    orbita: { raio: "400%", fov: "30deg", inclinacao: "2deg" }, luz: { y: 3, escala: 1.04 } },
  { ...MODA, idx: 0, pilha: true, data: "ago/2021", meta: "Fargo · Concepção, produção e styling", tipo: "campanha", acento: "campanha e ensaio, do conceito à imagem", nivel: 3,
    atributos: [["Criação", 95], ["Produção", 90], ["Styling", 85], ["Conteúdo", 60]],
    resultados: [], thumb: "assets/moda/fargo-faz-sol-1.webp", thumb2: "assets/moda/fargo-faz-sol-2.webp", model: "assets/modelos/fargo-faz-sol.glb",
    orbita: { raio: "400%", fov: "30deg", inclinacao: "-3deg" }, luz: { y: 0, escala: 1.1 } },
  { ...MODA, idx: 2, pilha: true, data: "out/2020", meta: "Vila Sol · Concepção, produção e styling", tipo: "campanha", acento: "um dia no paraíso, da campanha ao ensaio", nivel: 3,
    atributos: [["Criação", 95], ["Styling", 85], ["Direção", 80], ["Produção", 80]],
    resultados: [], thumb: "assets/moda/vila-sol-oasis-1.webp", thumb2: "assets/moda/vila-sol-oasis-2.webp", model: "assets/modelos/vila-sol-oasis.glb",
    orbita: { raio: "400%", fov: "30deg", inclinacao: "3deg" }, luz: { y: 2, escala: 1.06 } },
];

export const FILTROS = [
  { id: "todos", nome: "Todos" },
  { id: "csl", nome: "Cineteatro São Luiz" },
  { id: "ea", nome: "Enem Action" },
  { id: "moda", nome: "Moda" },
];
