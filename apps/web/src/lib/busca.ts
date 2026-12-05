import { z } from "zod";
export const ANO_MIN = 2003;
export const ANO_MAX = 2023;
export const ANO_PADRAO = ANO_MAX;
export const LIMITES_META = { min: 40, max: 100 } as const;
export const LIMITES_CAMBIO = { min: 2, max: 10 } as const;
export const LIMITES_ICE = { min: 5, max: 60 } as const;
export const REFS = ["selecao", "grupo", "participacao"] as const;
export const TIERS = {
  grande: "grande escala industrial",
  media: "media escala",
  pequena: "pequena/marginal",
} as const;
export const ROTULO_DO_TIER = {
  grande: "grande porte",
  media: "médio porte",
  pequena: "pequeno porte",
} as const;
export const INDS = ["produtividade", "participacao", "mix"] as const;
export const JANELAS = [5, 10, 21] as const;
export const ORDENS = ["area", "participacao", "nome"] as const;
export const PERIODOS = ["3m", "12m", "5a"] as const;
export type Ref = (typeof REFS)[number];
export type TierSlug = keyof typeof TIERS;
export type Ind = (typeof INDS)[number];
export type Janela = (typeof JANELAS)[number];
export type Ordem = (typeof ORDENS)[number];
export type Periodo = (typeof PERIODOS)[number];
export type Busca = {
  ano: number;
  ref: Ref;
  tier?: TierSlug;
  ind: Ind;
  janela: Janela;
  meta?: number;
  cambio?: number;
  ice?: number;
  micro?: string;
  area_min: number;
  ordem: Ordem;
  pagina: number;
  uf?: string;
  periodo: Periodo;
};
export type ChaveBusca = keyof Busca;
export const CHAVES: readonly ChaveBusca[] = [
  "ano",
  "ref",
  "tier",
  "ind",
  "janela",
  "meta",
  "cambio",
  "ice",
  "micro",
  "area_min",
  "ordem",
  "pagina",
  "uf",
  "periodo",
];
export const PADROES: Partial<Busca> = {
  ano: ANO_PADRAO,
  ref: "grupo",
  ind: "produtividade",
  janela: 10,
  area_min: 0,
  ordem: "area",
  pagina: 1,
  periodo: "12m",
};
function daLista<T extends string | number>(valores: readonly T[]) {
  return z.custom<T>((v) => (valores as readonly unknown[]).includes(v));
}
function numeroDe(valor: unknown) {
  return typeof valor === "string" && /^\d+(\.\d+)?$/.test(valor) ? Number(valor) : valor;
}
function inteiro(min: number, max: number = Number.MAX_SAFE_INTEGER) {
  return z.preprocess(numeroDe, z.number().int().min(min).max(max));
}
function decimal(min: number, max: number) {
  return z.preprocess(numeroDe, z.number().min(min).max(max));
}
export const VALIDADORES: { [K in ChaveBusca]-?: z.ZodType<NonNullable<Busca[K]>> } = {
  ano: inteiro(ANO_MIN, ANO_MAX),
  ref: daLista(REFS),
  tier: daLista(Object.keys(TIERS) as TierSlug[]),
  ind: daLista(INDS),
  janela: z.preprocess(numeroDe, daLista(JANELAS)),
  meta: decimal(LIMITES_META.min, LIMITES_META.max),
  cambio: decimal(LIMITES_CAMBIO.min, LIMITES_CAMBIO.max),
  ice: decimal(LIMITES_ICE.min, LIMITES_ICE.max),
  micro: z.string().regex(/^\d{5}$/),
  area_min: inteiro(0),
  ordem: daLista(ORDENS),
  pagina: inteiro(1),
  uf: z.string().regex(/^[A-Z]{2}$/),
  periodo: daLista(PERIODOS),
};
export const ESQUEMAS = {
  ano: VALIDADORES.ano.catch(ANO_PADRAO),
  ref: VALIDADORES.ref.catch("grupo"),
  tier: VALIDADORES.tier.optional().catch(undefined),
  ind: VALIDADORES.ind.catch("produtividade"),
  janela: VALIDADORES.janela.catch(10),
  meta: VALIDADORES.meta.optional().catch(undefined),
  cambio: VALIDADORES.cambio.optional().catch(undefined),
  ice: VALIDADORES.ice.optional().catch(undefined),
  micro: VALIDADORES.micro.optional().catch(undefined),
  area_min: VALIDADORES.area_min.catch(0),
  ordem: VALIDADORES.ordem.catch("area"),
  pagina: VALIDADORES.pagina.catch(1),
  uf: VALIDADORES.uf.optional().catch(undefined),
  periodo: VALIDADORES.periodo.catch("12m"),
};
export const ROTAS = [
  "panorama",
  "uf",
  "microrregiao",
  "municipio",
  "municipios",
  "cenarios",
  "mercado",
  "prioridades",
  "metodologia",
] as const;
export type Rota = (typeof ROTAS)[number];
export const ESCOPO = {
  panorama: ["ano", "ref", "tier", "ind", "janela"],
  uf: ["ano", "ref", "tier", "ind", "janela", "meta", "cambio", "ice"],
  microrregiao: ["ano", "ref", "tier", "ind", "janela"],
  municipio: ["ano", "ref", "tier", "ind", "janela"],
  municipios: ["ano", "ref", "tier", "ind", "janela", "micro", "area_min", "ordem", "pagina"],
  cenarios: ["uf", "ano", "ref", "tier", "janela", "meta", "cambio", "ice"],
  mercado: ["periodo", "cambio", "ice"],
  prioridades: ["uf", "ano"],
  metodologia: [],
} as const satisfies Record<Rota, readonly ChaveBusca[]>;
export const VISIVEIS = {
  panorama: ["ano", "ref", "tier", "ind", "janela"],
  uf: ["ano", "ref", "janela", "meta"],
  microrregiao: ["ano", "janela"],
  municipio: ["ano"],
  municipios: ["ano", "area_min", "ordem"],
  cenarios: ["uf", "ano", "ref", "janela", "meta", "cambio", "ice"],
  mercado: ["periodo", "cambio", "ice"],
  prioridades: ["ano", "uf"],
  metodologia: [],
} as const satisfies Record<Rota, readonly ChaveBusca[]>;
export type BuscaBruta = Partial<Record<ChaveBusca, unknown>>;
export type BuscaDaRota<R extends Rota> = Pick<Busca, (typeof ESCOPO)[R][number]>;
export function validarChaves(
  chaves: readonly ChaveBusca[],
  bruto: Readonly<Record<string, unknown>>,
): Partial<Busca> {
  const resultado: Record<string, unknown> = {};
  for (const chave of chaves) {
    const valor: unknown = ESQUEMAS[chave].parse(bruto[chave]);
    if (valor !== undefined) resultado[chave] = valor;
  }
  return resultado;
}
export function validarBusca<R extends Rota>(
  rota: R,
  bruto: Readonly<Record<string, unknown>>,
): BuscaDaRota<R> {
  return validarChaves(ESCOPO[rota], bruto) as BuscaDaRota<R>;
}
