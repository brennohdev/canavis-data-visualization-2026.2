const UF = {
  sigla: "PB",
  territorio_id: "uf:25",
  nome: "Paraíba",
  ano: 2023,
  produtividade_t_ha: 55.653875,
  quantidade_produzida_t: 5630113,
  area_colhida_ha: 101163,
};

const PANORAMA = {
  territorio: "uf:25",
  ano: 2023,
  situacao: "presente",
  quantidade_produzida_t: 5630113,
  area_colhida_ha: 101163,
  industria: null,
  indicadores: [
    { id: "produtividade_ponderada", nome: "", unidade: "t/ha", sentido: "maior_melhor", valor: 64.7 },
    { id: "desvio_vs_selecao", nome: "", unidade: "%", sentido: "maior_melhor", valor: -16.96 },
    { id: "desvio_vs_grupo", nome: "", unidade: "%", sentido: "maior_melhor", valor: 3.41 },
    { id: "participacao_regional", nome: "", unidade: "%", sentido: "neutro", valor: 0.9 },
  ],
};

function municipio(indice: number, area: number) {
  return {
    territorio_id: `municipio:25${String(indice).padStart(5, "0")}`,
    nome: `Município ${indice}`,
    quantidade_produzida_t: area * 50,
    area_colhida_ha: area,
    produtividade_t_ha: 50,
    participacao_area_pb: area / 1000,
    situacao: "presente",
  };
}

export const MUNICIPIOS = {
  ano: 2023,
  cobertura: { presente: 25, sem_producao: 0, suprimido: 0, sem_registro: 0 },
  itens: Array.from({ length: 25 }, (_, i) => municipio(i + 1, (25 - i) * 100)),
};

const TERRITORIOS_UF = [
  { territorio_id: "uf:25", nome: "Paraíba", nivel: "uf", uf: "PB", tier: "media escala" },
  { territorio_id: "uf:15", nome: "Pará", nivel: "uf", uf: "PA", tier: "media escala" },
  { territorio_id: "uf:35", nome: "São Paulo", nivel: "uf", uf: "SP", tier: "grande escala industrial" },
  { territorio_id: "uf:26", nome: "Pernambuco", nivel: "uf", uf: "PE", tier: "grande escala industrial" },
  { territorio_id: "uf:12", nome: "Acre", nivel: "uf", uf: "AC", tier: "pequena/marginal" },
];
const TERRITORIOS_MICRO = [
  { territorio_id: "microrregiao:25021", nome: "Sapé - PB", nivel: "microrregiao", uf: "PB", tier: null },
  { territorio_id: "microrregiao:25013", nome: "Curimataú Oriental - PB", nivel: "microrregiao", uf: "PB", tier: null },
];
const TERRITORIOS_MUNICIPIO = [
  { territorio_id: "municipio:2507507", nome: "João Pessoa - PB", nivel: "municipio", uf: "PB", tier: null },
];
const VALORES_RANKING: Record<string, Record<string, number | null>> = {
  desvio_vs_grupo: { "uf:25": 3.41, "uf:15": 10.6, "uf:35": 1.62, "uf:26": -21.64, "uf:12": null },
  desvio_vs_selecao: { "uf:25": -16.96, "uf:15": -5, "uf:35": 1.62, "uf:26": -21.64, "uf:12": -25 },
  participacao_regional: { "uf:25": 0.9, "uf:15": 1.2, "uf:35": 55, "uf:26": 3, "uf:12": 0.01 },
  produtividade_ponderada: { "uf:25": 64.69, "uf:15": 69.19, "uf:35": 78, "uf:26": 52, "uf:12": 40 },
};
function ranking(url: URL) {
  const nivel = url.searchParams.get("nivel");
  const indicador = url.searchParams.get("indicador") ?? "produtividade_ponderada";
  if (nivel === "microrregiao") {
    const itens = [
      { posicao: 1, territorio_id: "microrregiao:25021", nome: "Sapé - PB", valor: 64.87, situacao: "presente" },
      { posicao: 2, territorio_id: "microrregiao:25013", nome: "Curimataú Oriental - PB", valor: 50, situacao: "presente" },
      { posicao: null, territorio_id: "microrregiao:25099", nome: "Esperança - PB", valor: null, situacao: "sem_producao" },
      { posicao: null, territorio_id: "microrregiao:25098", nome: "Umbuzeiro - PB", valor: null, situacao: "suprimido" },
    ];
    return { nivel, indicador, ano: 2023, itens, status: "ok" };
  }
  const valores = VALORES_RANKING[indicador] ?? {};
  const itens = TERRITORIOS_UF.map((t) => ({
    territorio_id: t.territorio_id,
    nome: t.nome,
    valor: valores[t.territorio_id] ?? null,
    situacao: "presente",
  }))
    .sort((a, b) => (b.valor ?? -1e9) - (a.valor ?? -1e9))
    .map((item, i) => ({ ...item, posicao: item.valor === null ? null : i + 1 }));
  return { nivel: "uf", indicador, ano: 2023, itens, status: "ok" };
}
function serieIndicador(url: URL) {
  const territorio = url.searchParams.get("territorio") ?? "uf:25";
  const indicador = url.searchParams.get("indicador") ?? "produtividade_t_ha";
  const pontos = Array.from({ length: 21 }, (_, i) => ({
    ano: 2003 + i,
    valor: i === 20 ? 64.69 : 50 + (i % 4),
    situacao: "presente",
  }));
  const tendencia = (janela: number, semUltimo: boolean) => ({
    janela,
    sem_ultimo_ano: semUltimo,
    inclinacao_t_ha_ano: 0.49,
    erro_padrao: 0.3,
    ic95_inferior: -0.24,
    ic95_superior: 1.22,
    n: janela,
    ano_inicial: semUltimo ? 2013 : 2014,
    ano_final: semUltimo ? 2022 : 2023,
    classe: "estavel",
    status: "ok",
  });
  return {
    territorio,
    indicador,
    unidade: "t/ha",
    pontos,
    tendencias: [5, 10, 21].flatMap((j) => [tendencia(j, false), tendencia(j, true)]),
  };
}
const INSIGHTS = {
  itens: [
    {
      regra_id: "R01",
      funcao: "descrever",
      texto: "Recorte: Paraíba, 2023. Produtividade de 64,69 t/ha (IBGE PAM, 2023).",
      severidade: "info",
      evidencias: { ano: 2023 },
      limitacoes: [],
    },
  ],
};
function municipiosDe(url: URL) {
  const micro = url.searchParams.get("micro");
  if (micro === null) return MUNICIPIOS;
  const itens = MUNICIPIOS.itens.slice(0, 3).map((item) => ({ ...item, microrregiao: micro }));
  return { ano: 2023, cobertura: { presente: 3, sem_producao: 0, suprimido: 0, sem_registro: 0 }, itens };
}
function serie(serie_id: string, fonte_id: string, unidade: string, pontos: [string, number][]) {
  return {
    serie_id,
    fonte_id,
    unidade,
    agregacao: "bruta",
    pontos: pontos.map(([data, valor]) => ({ data, valor })),
  };
}
function fonte(fonte_id: string, nome: string, extra: Record<string, unknown> = {}) {
  return {
    fonte_id,
    nome,
    status: "ok",
    origem: "snapshot",
    coletado_em: "2026-11-30T19:19:59Z",
    defasagem_dias: 0,
    licenca: "livre",
    atribuicao: nome,
    url: "https://exemplo.invalido",
    nao_oficial: false,
    erro: null,
    dado_ate: "2026-11-30",
    ...extra,
  };
}
export const MERCADO_CAMBIO = {
  fontes: [fonte("bcb_sgs", "Banco Central do Brasil, PTAX")],
  series: [
    serie("cambio_usd_brl", "bcb_sgs", "BRL/USD", [
      ["2026-09-01", 5.0],
      ["2026-10-01", 5.25],
      ["2026-11-30", 5.5],
    ]),
  ],
  observacoes: [],
};
export const MERCADO_ACUCAR = {
  fontes: [
    fonte("yahoo", "Yahoo Finance, açúcar nº 11", { nao_oficial: true }),
    fonte("fred", "FRED, preço mundial do açúcar", { defasagem_dias: 87, dado_ate: "2026-09-01" }),
  ],
  series: [
    serie("acucar_ny11_fechamento", "yahoo", "USc/lb", [
      ["2026-09-01", 18],
      ["2026-10-01", 19],
      ["2026-11-30", 20],
    ]),
    serie("acucar_isa_fred", "fred", "USc/lb", [["2026-09-01", 17.9]]),
  ],
  observacoes: [],
};
export const MERCADO_PAISES = {
  fontes: [fonte("usda_psd", "USDA PSD", { defasagem_dias: 330, dado_ate: "2026-01-01" })],
  series: ["br", "in", "th", "cn"].flatMap((pais, indice) => [
    serie(`psd_${pais}_producao`, "usda_psd", "mil t", [["2026-01-01", 40000 - indice * 9000]]),
    serie(`psd_${pais}_exportacoes`, "usda_psd", "mil t", [["2026-01-01", 30000 - indice * 8000]]),
  ]),
  observacoes: [],
};
export const MERCADO_COT = {
  fontes: [fonte("cftc", "CFTC COT", { defasagem_dias: 10, dado_ate: "2026-11-17" })],
  series: [
    serie("cot_acucar_managed_money_long", "cftc", "contratos", [["2026-11-10", 280000], ["2026-11-17", 276000]]),
    serie("cot_acucar_managed_money_short", "cftc", "contratos", [["2026-11-10", 90000], ["2026-11-17", 89000]]),
    serie("cot_acucar_produtores_long", "cftc", "contratos", [["2026-11-10", 220000], ["2026-11-17", 226000]]),
    serie("cot_acucar_produtores_short", "cftc", "contratos", [["2026-11-10", 520000], ["2026-11-17", 529000]]),
  ],
  observacoes: [],
};
export async function respostaDeApi(url: string | URL | Request): Promise<Response> {
  const endereco = String(url);
  const analisada = new URL(endereco, "http://localhost");
  let corpo: unknown = UF;
  if (endereco.includes("/indicadores/panorama")) corpo = PANORAMA;
  if (endereco.includes("/indicadores/ranking")) corpo = ranking(analisada);
  if (endereco.includes("/indicadores/serie")) corpo = serieIndicador(analisada);
  if (endereco.includes("/api/v1/insights")) corpo = INSIGHTS;
  if (endereco.includes("/api/v1/territorios")) {
    const nivel = analisada.searchParams.get("nivel");
    const lista =
      nivel === "microrregiao"
        ? TERRITORIOS_MICRO
        : nivel === "municipio"
          ? TERRITORIOS_MUNICIPIO
          : TERRITORIOS_UF;
    corpo = { territorios: lista };
  }
  if (endereco.includes("/api/v1/municipios")) corpo = municipiosDe(analisada);
  if (endereco.includes("/api/v1/mercado/cambio")) corpo = MERCADO_CAMBIO;
  if (endereco.includes("/api/v1/mercado/acucar")) corpo = MERCADO_ACUCAR;
  if (endereco.includes("/api/v1/mercado/paises")) corpo = MERCADO_PAISES;
  if (endereco.includes("/api/v1/mercado/cot")) corpo = MERCADO_COT;
  return new Response(JSON.stringify(corpo), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}
