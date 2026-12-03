import type { Rota } from "./busca";
export const NOME_DO_INDICADOR = {
  produtividade_ponderada: "Produtividade ponderada pela área",
  participacao_regional: "Participação regional",
  participacao_municipio_area_pb: "Participação do município na área colhida da Paraíba",
  desvio_vs_selecao: "Desvio da produtividade contra a seleção",
  desvio_vs_grupo: "Desvio da produtividade contra as UFs de porte parecido",
  share_atr_acucar: "Participação do açúcar no ATR",
  share_atr_etanol: "Participação do etanol no ATR",
  nivel_suavizado: "Nível suavizado da produtividade",
  oscilacao: "Oscilação da produtividade",
  tendencia_inclinacao_5a: "Tendência da produtividade em 5 anos",
  tendencia_inclinacao_10a: "Tendência da produtividade em 10 anos",
  tendencia_inclinacao_21a: "Tendência da produtividade em 21 anos",
  tendencia_inclinacao_sem_ultimo_ano: "Tendência da produtividade sem o último ano",
  situacao_cobertura: "Situação de cobertura do dado",
  cambio_ptax: "Dólar PTAX (venda)",
  preco_ice_acucar: "Açúcar nº 11 na bolsa ICE",
  acucar_em_reais: "Açúcar em reais por tonelada",
  posicao_liquida_cot: "Posição líquida dos fundos no açúcar",
  balanco_acucar_paises: "Açúcar por país",
} as const;
export type IdIndicador = keyof typeof NOME_DO_INDICADOR;
const TENDENCIAS = [
  "tendencia_inclinacao_5a",
  "tendencia_inclinacao_10a",
  "tendencia_inclinacao_21a",
  "tendencia_inclinacao_sem_ultimo_ano",
] as const;
export const INDICADORES_POR_ROTA = {
  panorama: [
    "produtividade_ponderada",
    "desvio_vs_grupo",
    "desvio_vs_selecao",
    "participacao_regional",
  ],
  uf: [
    "produtividade_ponderada",
    "desvio_vs_grupo",
    "desvio_vs_selecao",
    "participacao_regional",
    "share_atr_acucar",
    "share_atr_etanol",
    "nivel_suavizado",
    "oscilacao",
    ...TENDENCIAS,
  ],
  microrregiao: [
    "produtividade_ponderada",
    "participacao_municipio_area_pb",
    "situacao_cobertura",
    "nivel_suavizado",
    ...TENDENCIAS,
  ],
  municipio: [
    "participacao_municipio_area_pb",
    "produtividade_ponderada",
    "situacao_cobertura",
  ],
  municipios: [
    "participacao_municipio_area_pb",
    "produtividade_ponderada",
    "situacao_cobertura",
  ],
  cenarios: [
    "produtividade_ponderada",
    "desvio_vs_grupo",
    "desvio_vs_selecao",
    "acucar_em_reais",
    "preco_ice_acucar",
    "cambio_ptax",
  ],
  mercado: [
    "cambio_ptax",
    "preco_ice_acucar",
    "acucar_em_reais",
    "posicao_liquida_cot",
    "balanco_acucar_paises",
  ],
  prioridades: [
    "produtividade_ponderada",
    "desvio_vs_grupo",
    "share_atr_acucar",
    "situacao_cobertura",
    "tendencia_inclinacao_5a",
    "tendencia_inclinacao_10a",
  ],
  metodologia: [],
} as const satisfies Record<Rota, readonly IdIndicador[]>;
export const ANCORA_DA_METODOLOGIA = {
  atualizacao: "atualizacao",
  fontes: "fontes",
  limitacoes: "limitacoes",
  indicadores: "indicadores",
  parametros: "parametros",
} as const;
export const INDICADOR_DA_BUSCA = {
  produtividade: "produtividade_ponderada",
  participacao: "participacao_regional",
  mix: "share_atr_acucar",
} as const satisfies Record<string, IdIndicador>;
