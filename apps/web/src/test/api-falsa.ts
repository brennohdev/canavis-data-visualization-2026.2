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
  let corpo: unknown = UF;
  if (endereco.includes("/indicadores/panorama")) corpo = PANORAMA;
  if (endereco.includes("/api/v1/municipios")) corpo = MUNICIPIOS;
  if (endereco.includes("/api/v1/mercado/cambio")) corpo = MERCADO_CAMBIO;
  if (endereco.includes("/api/v1/mercado/acucar")) corpo = MERCADO_ACUCAR;
  if (endereco.includes("/api/v1/mercado/paises")) corpo = MERCADO_PAISES;
  if (endereco.includes("/api/v1/mercado/cot")) corpo = MERCADO_COT;
  return new Response(JSON.stringify(corpo), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}
