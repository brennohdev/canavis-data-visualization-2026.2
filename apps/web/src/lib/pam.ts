import type { Ref } from "@/lib/busca";
import { formatarPercentualCurto } from "@/lib/formato";
import type { PanoramaResposta } from "@/lib/api";
export const MINIMO_PRODUTORES = 5;
export const ANO_DIVISAO_EXPLORATORIA = 2013;
export const FASES = [
  { id: "fase-1", de: 2003, ate: 2012 },
  { id: "fase-2", de: 2013, ate: 2022 },
] as const;
export type Sentido = "alta" | "queda" | "estavel";
export interface MedidaDaRef {
  id: "desvio_vs_selecao" | "desvio_vs_grupo" | "participacao_regional";
  rotuloKpi: string;
  eixo: string;
  unidadeBarra: string;
  comSinal: boolean;
  contra: string;
  curto: string;
}
export const MEDIDA_DA_REF: Record<Ref, MedidaDaRef> = {
  selecao: {
    id: "desvio_vs_selecao",
    rotuloKpi: "Contra a seleção de UFs",
    eixo: "Desvio da produtividade contra a seleção de UFs (%)",
    unidadeBarra: "%",
    comSinal: true,
    contra: "média das UFs com dados",
    curto: "da seleção de UFs",
  },
  grupo: {
    id: "desvio_vs_grupo",
    rotuloKpi: "Contra as UFs de porte parecido",
    eixo: "Desvio da produtividade contra as UFs de porte parecido (%)",
    unidadeBarra: "%",
    comSinal: true,
    contra: "média das UFs de porte parecido",
    curto: "das UFs de porte parecido",
  },
  participacao: {
    id: "participacao_regional",
    rotuloKpi: "Participação na produção",
    eixo: "Participação na produção das UFs com dados (%)",
    unidadeBarra: "%",
    comSinal: false,
    contra: "produção das UFs com dados",
    curto: "da produção das UFs",
  },
};
export function sentidoDe(valor: number): Sentido {
  if (valor > 0) return "alta";
  if (valor < 0) return "queda";
  return "estavel";
}
export function valorDoIndicador(panorama: PanoramaResposta | undefined, id: string): number | null {
  return panorama?.indicadores.find((item) => item.id === id)?.valor ?? null;
}
export interface ComparacaoProdutividade {
  diferenca: number;
  sentido: "acima" | "abaixo" | "igual";
}
export function compararProdutividade(
  produtividade: number,
  referencia: number,
): ComparacaoProdutividade {
  const diferenca = produtividade - referencia;
  return {
    diferenca,
    sentido: diferenca > 0 ? "acima" : diferenca < 0 ? "abaixo" : "igual",
  };
}
export function tituloDoAchado(
  nome: string,
  ano: number,
  ref: Ref,
  valor: number | null,
): string {
  if (valor === null) return `${nome} em ${ano}: sem dado para esta comparação`;
  if (ref === "participacao") {
    return `${nome} em ${ano}: ${formatarPercentualCurto(valor)} da produção das UFs com dados`;
  }
  const contra = MEDIDA_DA_REF[ref].contra;
  if (Math.abs(valor) < 0.05) return `${nome} em ${ano}: produtividade igual à ${contra}`;
  const posicao = valor > 0 ? "acima" : "abaixo";
  return `${nome} em ${ano}: produtividade ${formatarPercentualCurto(valor)} ${posicao} da ${contra}`;
}
export interface PontoAnual {
  ano: number;
  valor: number | null;
}
export interface FaseMedia {
  id: string;
  rotulo: string;
  de: number;
  ate: number;
  media: number | null;
  n: number;
}
export function mediaPorFase(pontos: readonly PontoAnual[]): FaseMedia[] {
  return FASES.map((fase) => {
    const valores = pontos
      .filter((ponto) => ponto.ano >= fase.de && ponto.ano <= fase.ate && ponto.valor !== null)
      .map((ponto) => ponto.valor as number);
    const media = valores.length === 0 ? null : valores.reduce((a, b) => a + b, 0) / valores.length;
    return {
      id: fase.id,
      rotulo: `${fase.de}–${String(fase.ate).slice(2)}`,
      de: fase.de,
      ate: fase.ate,
      media,
      n: valores.length,
    };
  });
}
export interface ItemPar {
  id: string;
  sigla: string;
  nome: string;
  tier: string | null;
}
export interface PosicaoNoGrupo {
  posicao: number;
  total: number;
}
export function posicaoNoGrupo(
  alvoId: string,
  tier: string | null,
  ranking: readonly { territorio_id: string; valor: number | null }[],
  pares: readonly ItemPar[],
): PosicaoNoGrupo | undefined {
  if (tier === null) return undefined;
  const doGrupo = new Set(pares.filter((par) => par.tier === tier).map((par) => par.id));
  const ordenados = ranking
    .filter((item) => item.valor !== null && doGrupo.has(item.territorio_id))
    .sort((a, b) => (b.valor as number) - (a.valor as number));
  const indice = ordenados.findIndex((item) => item.territorio_id === alvoId);
  return indice < 0 ? undefined : { posicao: indice + 1, total: ordenados.length };
}
export function nomeCurto(nome: string): string {
  return nome.replace(/ - [A-Z]{2}$/, "");
}
export function diferencaParaAnoAnterior(
  pontos: readonly PontoAnual[] | undefined,
  ano: number,
): { diferenca: number; anterior: number } | undefined {
  const atual = pontos?.find((ponto) => ponto.ano === ano)?.valor;
  const anterior = pontos?.find((ponto) => ponto.ano === ano - 1)?.valor;
  if (atual === undefined || atual === null || anterior === undefined || anterior === null) {
    return undefined;
  }
  return { diferenca: atual - anterior, anterior: ano - 1 };
}

export interface EstadoDoItem {
  ausente: boolean;
  valor: number | null;
  texto?: string;
}
export function estadoDaSituacao(situacao: string, valor: number | null): EstadoDoItem {
  if (valor !== null) return { ausente: false, valor };
  if (situacao === "sem_producao") return { ausente: false, valor: 0, texto: "0 · sem produção" };
  return { ausente: true, valor: null, texto: "sem informação" };
}
