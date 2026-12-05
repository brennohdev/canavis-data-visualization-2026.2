import type { CenarioMeta, CenarioPreco, SimulacaoResposta } from "./api";
import type { VariacaoKpi } from "@/components/dados/kpi";
import type { Ref } from "./busca";
import {
  formatarDecimal,
  formatarDiferencaProdutividade,
  formatarPercentualSinal,
  formatarUmaCasa,
} from "./formato";
import { formatarReaisPorTonelada } from "./mercado";
type Id = CenarioMeta["id"];
export const ETIQUETA: Record<Id, string> = {
  base: "Base",
  alt1: "Alternativo 1",
  alt2: "Alternativo 2",
  ativo: "Seu cenário",
};
export interface ReferenciaDeMeta {
  ref: "grupo" | "selecao";
  ajustada: boolean;
}
export function referenciaDeMeta(ref: Ref): ReferenciaDeMeta {
  if (ref === "participacao") return { ref: "grupo", ajustada: true };
  return { ref, ajustada: false };
}
export function focoDeMeta(simulacao: SimulacaoResposta): CenarioMeta | undefined {
  return simulacao.metas.find((item) => item.id === "ativo") ?? simulacao.metas[0];
}
export function focoDePreco(simulacao: SimulacaoResposta): CenarioPreco | undefined {
  return simulacao.precos.find((item) => item.id === "ativo") ?? simulacao.precos[0];
}
export function rotuloCurtoDaMeta(item: CenarioMeta): string {
  if (item.id === "ativo") return "Sua meta";
  if (item.rotulo.startsWith("máximo")) return "Pico da série";
  return item.rotulo.includes("porte parecido") ? "Média de porte parecido" : "Média das UFs";
}
export function tituloDeCenarios(simulacao: SimulacaoResposta): string {
  const foco = focoDeMeta(simulacao);
  const abertura = `${simulacao.territorio} em ${simulacao.ano}`;
  if (foco === undefined) return `${abertura}: sem meta para comparar`;
  const alvo =
    foco.id === "ativo"
      ? `meta de ${formatarDecimal(foco.meta_t_ha)} t/ha`
      : `${foco.rotulo} (${formatarUmaCasa(foco.meta_t_ha)} t/ha)`;
  const distancia = formatarUmaCasa(Math.abs(foco.distancia_t_ha));
  if (Math.abs(foco.distancia_t_ha) < 0.05) return `${abertura}: produtividade igual à ${alvo}`;
  return foco.distancia_t_ha < 0
    ? `${abertura}: faltaram ${distancia} t/ha para a ${alvo}`
    : `${abertura}: ${distancia} t/ha acima da ${alvo}`;
}
export function textoDeDistancia(item: CenarioMeta): string {
  return `${formatarDiferencaProdutividade(item.distancia_t_ha)} (${formatarPercentualSinal(item.distancia_pct)})`;
}
export function textoDeAnos(item: CenarioMeta): string {
  return `${item.anos_atingidos} de ${item.anos_total} anos`;
}
export function textoDeVariacaoBase(item: CenarioPreco): string {
  if (item.variacao_base_pct !== null) return formatarPercentualSinal(item.variacao_base_pct);
  if (item.variacao_90_dias_pct !== null) return `${formatarPercentualSinal(item.variacao_90_dias_pct)} em 90 dias`;
  return "referência";
}
export function textoDeConversao(item: CenarioPreco): string {
  return `ICE ${formatarDecimal(item.ice_us_centavos_lb)} US¢/lb, câmbio R$ ${formatarDecimal(item.cambio_reais_por_us)}`;
}
export function valorEmReais(item: CenarioPreco): string {
  return formatarReaisPorTonelada(item.reais_por_t);
}
export function variacaoDoPreco(item: CenarioPreco): VariacaoKpi | undefined {
  if (item.variacao_base_pct !== null) {
    return {
      valor: item.variacao_base_pct,
      texto: formatarPercentualSinal(item.variacao_base_pct),
      contexto: " frente à base",
    };
  }
  if (item.variacao_90_dias_pct === null) return undefined;
  return {
    valor: item.variacao_90_dias_pct,
    texto: formatarPercentualSinal(item.variacao_90_dias_pct),
    contexto: " em cerca de 90 dias",
  };
}
