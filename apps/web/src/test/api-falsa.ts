import type { MetodologiaResposta, SensibilidadeMixResposta } from "@/lib/api";
const UF = {
  sigla: "PB",
  territorio_id: "uf:25",
  nome: "Paraíba",
  ano: 2023,
  produtividade_t_ha: 64.6923844485,
  quantidade_produzida_t: 7066802,
  area_colhida_ha: 109237,
};

const PANORAMA = {
  territorio: "uf:25",
  ano: 2023,
  situacao: "presente",
  quantidade_produzida_t: 7066802,
  area_colhida_ha: 109237,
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
  { territorio_id: "uf:52", nome: "Goiás", nivel: "uf", uf: "GO", tier: "grande escala industrial" },
  { territorio_id: "uf:26", nome: "Pernambuco", nivel: "uf", uf: "PE", tier: "grande escala industrial" },
  { territorio_id: "uf:12", nome: "Acre", nivel: "uf", uf: "AC", tier: "pequena/marginal" },
  { territorio_id: "uf:53", nome: "Distrito Federal", nivel: "uf", uf: "DF", tier: "pequena/marginal" },
];
const TERRITORIOS_MICRO = [
  { territorio_id: "microrregiao:25021", nome: "Sapé - PB", nivel: "microrregiao", uf: "PB", tier: null },
  { territorio_id: "microrregiao:25013", nome: "Curimataú Oriental - PB", nivel: "microrregiao", uf: "PB", tier: null },
];
const TERRITORIOS_MUNICIPIO = [
  { territorio_id: "municipio:2507507", nome: "João Pessoa - PB", nivel: "municipio", uf: "PB", tier: null },
];
const VALORES_RANKING: Record<string, Record<string, number | null>> = {
  desvio_vs_grupo: { "uf:25": 3.407188, "uf:15": 10.602701, "uf:35": 1.615336, "uf:52": 5.855495, "uf:26": -21.642813, "uf:12": -24.998492, "uf:53": 142.607653 },
  desvio_vs_selecao: { "uf:25": -16.955541, "uf:15": -11.176871, "uf:35": 2.779474, "uf:52": 7.06821, "uf:26": -20.745122, "uf:12": -66.268012, "uf:53": 9.112983 },
  participacao_regional: { "uf:25": 0.903616, "uf:15": 0.154596, "uf:35": 56.146469, "uf:52": 10.433953, "uf:26": 2.057346, "uf:12": 0.001465, "uf:53": 0.002228 },
  produtividade_ponderada: { "uf:25": 64.6923844485, "uf:15": 69.19395639, "uf:35": 80.0661395516, "uf:52": 83.4071033364, "uf:26": 61.7402619338, "uf:12": null, "uf:53": 85 },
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
    return {
      nivel,
      indicador,
      ano: 2023,
      itens,
      status: "ok",
      referencia_produtividade_t_ha: null,
    };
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
  return {
    nivel: "uf",
    indicador,
    ano: 2023,
    itens,
    status: "ok",
    referencia_produtividade_t_ha:
      indicador === "produtividade_ponderada" ? 77.900903882 : null,
  };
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
function tendenciaItem(id: string, nome: string, classe: string, extra: Record<string, unknown> = {}) {
  const ok = classe !== "indisponivel";
  return {
    territorio_id: id,
    nome,
    status: ok ? "ok" : "serie_incompleta",
    classe,
    classe_sem_ultimo_ano: ok ? classe : null,
    inclinacao_t_ha_ano: ok ? (classe === "sobe" ? 0.8 : 0.2) : null,
    ic95_inferior: ok ? (classe === "sobe" ? 0.2 : -0.4) : null,
    ic95_superior: ok ? (classe === "sobe" ? 1.4 : 0.9) : null,
    inclinacao_robusta_t_ha_ano: ok ? 0.7 : null,
    robusta_concorda: classe === "sobe" ? true : null,
    n: ok ? 10 : 6,
    ano_inicial: 2014,
    ano_final: 2023,
    ...extra,
  };
}
function tendencias(url: URL) {
  return {
    nivel: url.searchParams.get("nivel") ?? "microrregiao",
    janela: Number(url.searchParams.get("janela") ?? 10),
    itens: [
      tendenciaItem("microrregiao:25021", "Sapé - PB", "sobe", { robusta_concorda: false, classe_sem_ultimo_ano: "estavel" }),
      tendenciaItem("microrregiao:25013", "Curimataú Oriental - PB", "estavel"),
      tendenciaItem("microrregiao:25099", "Esperança - PB", "indisponivel"),
    ],
  };
}
function leituraSensibilidade(base: string, janela: string, leitura: string, extra: Record<string, unknown> = {}) {
  return {
    base,
    janela_preco: janela,
    status: "ok",
    n: base === "niveis" ? 21 : 20,
    rho: 0.08,
    rho_ic95_inferior: -0.4,
    rho_ic95_superior: 0.52,
    inclinacao: base === "niveis" ? 1.9 : 0.8,
    inclinacao_ic95_inferior: base === "niveis" ? -4.0 : -0.9,
    inclinacao_ic95_superior: base === "niveis" ? 6.1 : 2.6,
    passo_do_preco: base === "niveis" ? 1000 : 10,
    p_permutacao: 0.73,
    p_ajustado: 1,
    leitura,
    ...extra,
  };
}
export function sensibilidadeMix(
  leituraPrincipal = "sem_relacao_clara",
  status = "ok",
): SensibilidadeMixResposta {
  const safras = Array.from({ length: 21 }, (_, i) => ({
    ano: 2005 + i,
    safra: `${2005 + i}/${String(6 + i).padStart(2, "0")}`,
    share_atr_acucar: 15 + ((i * 7) % 20),
    preco_reais_t: 450 + i * 100 + ((i * 37) % 90),
  }));
  return {
    uf: "PB",
    status,
    fonte_preco: "worldbank",
    fonte_cambio: "bcb_sgs",
    safras: status === "ok" ? safras : [],
    leituras:
      status === "ok"
        ? [
            leituraSensibilidade("niveis", "antes", leituraPrincipal),
            leituraSensibilidade("variacoes", "antes", "sem_relacao_clara"),
            leituraSensibilidade("niveis", "durante", "sem_relacao_clara"),
            leituraSensibilidade("variacoes", "durante", "sinal_isolado"),
          ]
        : [],
    faixa:
      status === "ok"
        ? [450, 900, 1350, 1800, 2250, 2500].map((x) => ({
            preco_reais_t: x,
            central: 21 + x / 500,
            inferior: 17 + x / 600,
            superior: 26 + x / 400,
          }))
        : [],
  } as SensibilidadeMixResposta;
}
function quadrado(deslocamento: number) {
  return {
    type: "Polygon",
    coordinates: [[[deslocamento, 0], [deslocamento, 1], [deslocamento + 1, 1], [deslocamento + 1, 0], [deslocamento, 0]]],
  };
}
function malha(url: URL) {
  const nivel = url.searchParams.get("nivel");
  const ids = nivel === "microrregiao"
    ? ["microrregiao:25021", "microrregiao:25013", "microrregiao:25099", "microrregiao:25098"]
    : TERRITORIOS_UF.map((t) => t.territorio_id);
  return {
    atribuicao: "Fonte: IBGE, Malhas Territoriais. Simplificação do CanaVis.",
    areas: ids.map((id, i) => ({ territorio_id: id, geometria: quadrado(i * 1.2) })),
  };
}
const INSIGHTS = {
  itens: [
    {
      regra_id: "R01",
      funcao: "descrever",
      texto: "Paraíba, 2023: produtividade de 64,69 t/ha (IBGE, Produção Agrícola Municipal).",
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
  fontes: [fonte("bcb_sgs", "Banco Central do Brasil: dólar PTAX (venda)")],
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
    fonte("yahoo", "Yahoo Finance: açúcar nº 11 da ICE (fechamento diário)", { nao_oficial: true }),
    fonte("fred", "FRED: preço mundial do açúcar (FMI, mensal)", { defasagem_dias: 87, dado_ate: "2026-09-01" }),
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
  fontes: [fonte("usda_psd", "USDA: oferta e demanda de açúcar por país (anual)", { defasagem_dias: 330, dado_ate: "2026-01-01" })],
  series: ["br", "in", "th", "cn"].flatMap((pais, indice) => [
    serie(`psd_${pais}_producao`, "usda_psd", "mil t", [["2026-01-01", 40000 - indice * 9000]]),
    serie(`psd_${pais}_exportacoes`, "usda_psd", "mil t", [["2026-01-01", 30000 - indice * 8000]]),
  ]),
  observacoes: [],
};
export const MERCADO_COT = {
  fontes: [fonte("cftc", "CFTC: posição dos fundos e dos produtores no açúcar (semanal)", { defasagem_dias: 10, dado_ate: "2026-11-17" })],
  series: [
    serie("cot_acucar_managed_money_long", "cftc", "contratos", [["2026-11-10", 280000], ["2026-11-17", 276000]]),
    serie("cot_acucar_managed_money_short", "cftc", "contratos", [["2026-11-10", 90000], ["2026-11-17", 89000]]),
    serie("cot_acucar_produtores_long", "cftc", "contratos", [["2026-11-10", 220000], ["2026-11-17", 226000]]),
    serie("cot_acucar_produtores_short", "cftc", "contratos", [["2026-11-10", 520000], ["2026-11-17", 529000]]),
  ],
  observacoes: [],
};
const PRODUTIVIDADE_SIMULADA = 64.69;
function leituraDeMeta(meta: number, rotulo: string) {
  const folga = PRODUTIVIDADE_SIMULADA - meta;
  const texto =
    folga < 0
      ? `Com a meta de ${meta} t/ha (${rotulo}), faltaram ${Math.abs(folga).toFixed(2)} t/ha para Paraíba em 2023.`
      : `Com a meta de ${meta} t/ha (${rotulo}), Paraíba em 2023 ficou ${folga.toFixed(2)} t/ha acima.`;
  return {
    regra_id: "R17",
    funcao: "destacar",
    texto,
    severidade: folga < 0 ? "atencao" : "info",
    evidencias: { meta_t_ha: meta, distancia_t_ha: folga },
    limitacoes: ["A meta foi atingida em 1 de 11 anos entre 2013 e 2023."],
  };
}
function cenarioDeMeta(id: string, rotulo: string, meta: number) {
  const folga = PRODUTIVIDADE_SIMULADA - meta;
  return {
    id,
    rotulo,
    meta_t_ha: meta,
    distancia_t_ha: folga,
    distancia_pct: (100 * folga) / meta,
    anos_atingidos: 1,
    anos_total: 11,
    leitura: leituraDeMeta(meta, rotulo),
  };
}
function cenarioDePreco(id: string, rotulo: string, ice: number, cambio: number) {
  const reais = ice * 22.0462 * cambio;
  const base = 18.27 * 22.0462 * 5.5686;
  const variacao = id === "base" ? null : (100 * (reais - base)) / base;
  return {
    id,
    rotulo,
    ice_us_centavos_lb: ice,
    cambio_reais_por_us: cambio,
    us_por_t: ice * 22.0462,
    reais_por_t: reais,
    variacao_base_pct: variacao,
    variacao_90_dias_pct: id === "base" ? 9.81 : null,
    leitura: {
      regra_id: "R18",
      funcao: "destacar",
      texto: `Em 01/12/2026, o açúcar a ${ice} US¢/lb na bolsa de Nova York (ICE) e o dólar a R$ ${cambio} equivalem a R$ ${Math.round(reais)}/t. É uma conversão aritmética, não é previsão.`,
      severidade: "info",
      evidencias: { reais_por_t: reais },
      limitacoes: ["Considera só ICE e câmbio; não inclui prêmio, frete, impostos nem custo."],
    },
  };
}
function simulacao(url: URL) {
  const numero = (chave: string) => {
    const valor = url.searchParams.get(chave);
    return valor === null ? undefined : Number(valor);
  };
  const meta = numero("meta");
  const cambio = numero("cambio");
  const ice = numero("ice");
  const metas = [
    cenarioDeMeta("base", "média ponderada das UFs de porte parecido", 62.56),
    cenarioDeMeta("alt1", "média ponderada das UFs com dados", 77.9),
    cenarioDeMeta("alt2", "máximo da própria série, 2013–2023", 64.69),
    ...(meta === undefined ? [] : [cenarioDeMeta("ativo", "meta informada", meta)]),
  ];
  const precos = [
    cenarioDePreco("base", "base", 18.27, 5.5686),
    cenarioDePreco("alt1", "câmbio +10%", 18.27, 6.12546),
    cenarioDePreco("alt2", "ICE −15%", 15.5295, 5.5686),
    ...(cambio === undefined && ice === undefined
      ? []
      : [cenarioDePreco("ativo", "valores informados", ice ?? 18.27, cambio ?? 5.5686)]),
  ];
  const foco = meta === undefined ? 0 : metas.length - 1;
  const focoPreco = cambio === undefined && ice === undefined ? 0 : precos.length - 1;
  return {
    uf: url.searchParams.get("uf") ?? "PB",
    territorio: "Paraíba",
    ano: 2023,
    produtividade_t_ha: PRODUTIVIDADE_SIMULADA,
    grupo: "médio porte",
    inicio_janela: 2013,
    fim_janela: 2023,
    ativo: meta !== undefined || cambio !== undefined || ice !== undefined,
    metas,
    precos,
    serie: Array.from({ length: 11 }, (_, i) => ({
      ano: 2013 + i,
      valor: i === 10 ? PRODUTIVIDADE_SIMULADA : 55 + (i % 4),
    })),
    data_preco: "2026-12-01",
    leitura: [metas[foco]?.leitura, precos[focoPreco]?.leitura],
  };
}
export const PRIORIDADES = {
  itens: [
    {
      regra_id: "R13",
      funcao: "sugerir",
      texto: "Vale revisar a priorização de área e tratos em Paraíba; confira a área colhida em 2023 (101163,00 ha) antes de decidir.",
      severidade: "atencao",
      evidencias: { ano: 2023 },
      limitacoes: [],
    },
    {
      regra_id: "R09",
      funcao: "destacar",
      texto: "Em 2023, a produtividade das microrregiões da Paraíba variou de 32,00 t/ha a 65,00 t/ha.",
      severidade: "atencao",
      evidencias: { minimo: 32, maximo: 65 },
      limitacoes: ["Empate técnico entre Sapé e Litoral Sul."],
    },
    {
      regra_id: "R10",
      funcao: "destacar",
      texto: "Na safra 2023/24 (estimativa da Conab), o açúcar representa 27,54% do ATR de Paraíba; mediana das UFs: 43,80%.",
      severidade: "atencao",
      evidencias: { share_atr_pct: 27.54, mediana_pct: 43.8 },
      limitacoes: ["Os fatores do CONSECANA usados na conversão para ATR são premissas ainda não confirmadas."],
    },
  ],
};
export const PRIORIDADES_RECUSA = {
  itens: [
    {
      regra_id: "R12",
      funcao: "sugerir",
      texto: "Dados insuficientes para recomendar nesta combinação: cobertura histórica insuficiente.",
      severidade: "recusa",
      evidencias: { ano: 2023 },
      limitacoes: [],
    },
  ],
};
export const METODOLOGIA: MetodologiaResposta = {
  versao: 1,
  atualizacao: {
    periodo_de_referencia_ate: 2023,
    ultima_coleta: "2026-12-02T02:41:39Z",
    processado_em: "2026-12-02T23:34:47Z",
  },
  parametros: [
    {
      id: "fator_atr_acucar",
      valor: 1.0495,
      unidade: "kg ATR por kg de açúcar",
      status: "premissa",
      origem: "Fator de conversão citado pelo CONSECANA-SP e pela Piracicaba Engenharia.",
    },
  ],
  indicadores: [
    {
      id: "produtividade_ponderada",
      nome: "Produtividade ponderada pela área",
      definicao: "Quantidade de cana produzida por hectare colhido em um recorte.",
      formula: "soma da cana produzida (t) ÷ soma da área colhida (ha)",
      unidade: "t/ha",
      sentido: "maior_melhor",
      periodicidade: "anual",
      fonte_id: "ibge_pam_1612",
      ultimo_ano: 2023,
      niveis: ["uf", "microrregiao", "municipio"],
      tratamento_ausencia: "Se faltar qualquer parcela, o resultado fica vazio.",
      limitacoes: ["A média simples das produtividades dá outro valor e não deve ser usada."],
    },
    {
      id: "tendencia_inclinacao_10a",
      nome: "Tendência da produtividade em 10 anos",
      nome_tecnico: "Mínimos quadrados com intervalo de 95%",
      definicao:
        "Quanto a produtividade aumentou ou diminuiu por ano, em média, nos últimos 10 anos, com a margem de incerteza.",
      formula: "Reta ajustada à produtividade de cada ano",
      unidade: "t/ha por ano",
      sentido: "maior_melhor",
      periodicidade: "anual",
      fonte_id: "ibge_pam_1612",
      ultimo_ano: 2023,
      niveis: ["uf", "microrregiao"],
      tratamento_ausencia: "Se faltar algum ano, a tendência não é calculada.",
      limitacoes: ["A margem de incerteza é aproximada."],
    },
    {
      id: "cambio_ptax",
      nome: "Dólar PTAX (venda)",
      definicao: "Taxa de câmbio do dólar americano em reais, na venda, divulgada pelo Banco Central.",
      formula: "Valor publicado pelo Banco Central, sem cálculo no app",
      unidade: "R$/US$",
      sentido: "neutro",
      periodicidade: "diária (dias úteis)",
      fonte_id: "bcb_sgs",
      ultimo_ano: null,
      niveis: [],
      tratamento_ausencia: "Fins de semana e feriados ficam sem cotação.",
      limitacoes: ["É uma taxa de referência do mercado interbancário."],
    },
    {
      id: "acucar_em_reais",
      nome: "Açúcar em reais por tonelada",
      definicao: "Preço do açúcar nº 11 da bolsa ICE convertido para reais por tonelada.",
      formula: "preço da ICE (US¢/lb) × 22,0462 × dólar PTAX (R$/US$)",
      unidade: "R$/t",
      sentido: "neutro",
      periodicidade: "diária (dias de negociação)",
      fonte_id: "yahoo",
      ultimo_ano: null,
      niveis: [],
      tratamento_ausencia: "Sem PTAX anterior ao primeiro dia de ICE, não há conversão.",
      limitacoes: ["É uma conversão aritmética, não é previsão."],
    },
  ],
  limitacoes: [
    {
      id: "zero-registrado-x-nao-divulgado",
      titulo: "Zero registrado não é o mesmo que dado não divulgado",
      texto: "Em 2023, a Paraíba tem 140 municípios com zero registrado e 1 com dado não divulgado.",
    },
    {
      id: "quebra-nao-confirmada",
      titulo: "Mudança de patamar não confirmada",
      nome_tecnico: "Teste de Chow em 2013, busca supF sem ponto fixo e correção por FDR entre as UFs",
      texto: "O ano de 2013 é uma divisão exploratória: os testes estatísticos não confirmam uma quebra.",
    },
  ],
  grupos_de_fontes: [
    { id: "producao-e-area", titulo: "Produção e área" },
    { id: "precos-e-cambio", titulo: "Preços e câmbio" },
  ],
  fontes: [
    {
      fonte_id: "ibge_pam_1612",
      nome: "IBGE, Produção Agrícola Municipal (PAM)",
      url: "https://sidra.ibge.gov.br/tabela/1612",
      licenca: "Os termos de uso do IBGE para este conjunto de dados não puderam ser confirmados.",
      termos_url: "https://www.ibge.gov.br/acesso-informacao/acoes-e-programas/termos-de-uso.html",
      termos_confirmados: false,
      nao_oficial: false,
      em_uso: true,
      nota: "Produção até 2023.",
      grupo_id: "producao-e-area",
      ultimo_ano: 2023,
      dado_ate: null,
      coletado_em: null,
    },
    {
      fonte_id: "yahoo",
      nome: "Yahoo Finance: açúcar nº 11 da ICE (fechamento diário)",
      url: "https://exemplo.invalido",
      licenca: "Os termos do Yahoo não permitem uso comercial sem autorização.",
      termos_url: "https://legal.yahoo.com/us/en/yahoo/terms/otos/index.html",
      termos_confirmados: true,
      nao_oficial: true,
      em_uso: true,
      nota: null,
      grupo_id: "precos-e-cambio",
      ultimo_ano: 2026,
      dado_ate: "2026-11-30",
      coletado_em: "2026-12-02T02:41:33Z",
    },
    {
      fonte_id: "cepea_esalq",
      nome: "Cepea/Esalq, indicadores de etanol e açúcar",
      url: "https://www.cepea.org.br/br/indicador/",
      licenca: "Creative Commons Atribuição-NãoComercial (CC BY-NC).",
      termos_url: "https://www.cepea.org.br/br/licenca-de-uso-de-dados.aspx",
      termos_confirmados: true,
      nao_oficial: false,
      em_uso: false,
      nota: "Não é usada no app, por causa da licença não comercial.",
      grupo_id: "precos-e-cambio",
      ultimo_ano: null,
      dado_ate: null,
      coletado_em: null,
    },
  ],
};
export const SUGESTAO_MUNICIPIOS = {
  resultados: 0,
  sugestao: { filtro: "area_min", resultados: 25, valor: null },
};
export const SUGESTAO_PANORAMA = {
  resultados: 0,
  sugestao: { filtro: "tier", resultados: 14, valor: null },
};
export const SUGESTAO_PRIORIDADES = {
  resultados: 0,
  sugestao: { filtro: "ano", resultados: 2, valor: "2022" },
};
export const SEM_SUGESTAO = { resultados: 0, sugestao: null };
export async function respostaDeApi(url: string | URL | Request): Promise<Response> {
  const endereco = String(url);
  const analisada = new URL(endereco, "http://localhost");
  let corpo: unknown = UF;
  if (endereco.includes("/indicadores/panorama")) corpo = PANORAMA;
  if (endereco.includes("/indicadores/ranking")) corpo = ranking(analisada);
  if (endereco.includes("/indicadores/serie")) corpo = serieIndicador(analisada);
  if (endereco.includes("/indicadores/tendencias")) corpo = tendencias(analisada);
  if (endereco.includes("/indicadores/sensibilidade-mix")) corpo = sensibilidadeMix();
  if (endereco.includes("/api/v1/insights")) corpo = INSIGHTS;
  if (endereco.includes("/api/v1/cenarios/simular")) corpo = simulacao(analisada);
  if (endereco.includes("/api/v1/prioridades")) corpo = PRIORIDADES;
  if (endereco.includes("/api/v1/territorios/malha")) corpo = malha(analisada);
  else if (endereco.includes("/api/v1/territorios")) {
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
  if (endereco.includes("/api/v1/metodologia")) corpo = METODOLOGIA;
  if (endereco.includes("/api/v1/filtros/municipios/sugestao")) corpo = SUGESTAO_MUNICIPIOS;
  if (endereco.includes("/api/v1/filtros/panorama/sugestao")) corpo = SUGESTAO_PANORAMA;
  if (endereco.includes("/api/v1/filtros/prioridades/sugestao")) corpo = SUGESTAO_PRIORIDADES;
  if (endereco.includes("/api/v1/mercado/cambio")) corpo = MERCADO_CAMBIO;
  if (endereco.includes("/api/v1/mercado/acucar")) corpo = MERCADO_ACUCAR;
  if (endereco.includes("/api/v1/mercado/paises")) corpo = MERCADO_PAISES;
  if (endereco.includes("/api/v1/mercado/cot")) corpo = MERCADO_COT;
  return new Response(JSON.stringify(corpo), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}
