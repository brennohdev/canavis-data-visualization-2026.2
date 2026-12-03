import { formatarDecimal } from "./formato";
type Evidencia = string | number;
export const NOME_DA_REGRA: Record<string, string> = {
  R01: "Resumo do recorte",
  R02: "Referência de comparação",
  R03: "Datas das fontes",
  R04: "Municípios da Paraíba",
  R05: "Distância da referência",
  R06: "Variação do ano",
  R07: "Tendências diferentes",
  R08: "Meta",
  R09: "Diferença entre microrregiões",
  R10: "Mix açúcar e etanol",
  R11: "Açúcar em reais",
  R12: "Dados insuficientes",
  R13: "Revisão de área e tratos",
  R14: "Pergunta ao comercial",
  R15: "Mercado internacional",
  R16: "Divisão exploratória",
  R17: "Meta do cenário",
  R18: "Açúcar em reais no cenário",
};
export const NOME_DO_TIPO: Record<string, string> = {
  descrever: "descrição",
  destacar: "destaque",
  sugerir: "sugestão",
};
export function nomeDaRegra(regra: string): string {
  return NOME_DA_REGRA[regra] ?? "Leitura dos dados";
}
export function nomeDoTipo(funcao: string): string {
  return NOME_DO_TIPO[funcao] ?? "leitura";
}
const ROTULOS: Record<string, { rotulo: string; unidade?: string }> = {
  ano: { rotulo: "Ano" },
  territorio: { rotulo: "Território" },
  pares: { rotulo: "UFs com dados no grupo" },
  desvio_pct: { rotulo: "Desvio contra a referência", unidade: "%" },
  variacao_pct: { rotulo: "Variação", unidade: "%" },
  meta_t_ha: { rotulo: "Meta", unidade: "t/ha" },
  distancia_t_ha: { rotulo: "Produtividade menos a meta", unidade: "t/ha" },
  anos_atingidos: { rotulo: "Anos em que a meta foi atingida" },
  anos_total: { rotulo: "Anos na janela" },
  ice_us_cents_lb: { rotulo: "Preço da ICE", unidade: "US¢/lb" },
  cambio_r_por_us: { rotulo: "Dólar", unidade: "R$/US$" },
  reais_por_t: { rotulo: "Açúcar em reais", unidade: "R$/t" },
  variacao_base_pct: { rotulo: "Variação frente à base", unidade: "%" },
  minimo: { rotulo: "Mínimo", unidade: "t/ha" },
  maximo: { rotulo: "Máximo", unidade: "t/ha" },
  share_atr_pct: { rotulo: "Açúcar no ATR", unidade: "%" },
  mediana_pct: { rotulo: "Mediana das UFs", unidade: "%" },
  defasagem_anos: { rotulo: "Diferença entre as fontes", unidade: "anos" },
  presente: { rotulo: "Municípios com produção" },
  sem_producao: { rotulo: "Municípios com zero registrado" },
  suprimido: { rotulo: "Municípios sem informação" },
  sem_registro: { rotulo: "Municípios sem registro" },
  ano_candidato: { rotulo: "Ano da divisão exploratória" },
  pais: { rotulo: "País" },
  safra: { rotulo: "Safra" },
};
export function rotuloDaEvidencia(chave: string): string {
  return ROTULOS[chave]?.rotulo ?? chave.replaceAll("_", " ");
}
export function textoDaEvidencia(chave: string, valor: Evidencia): string {
  if (typeof valor === "string") return valor;
  if (chave === "ano" || chave === "ano_candidato") return String(valor);
  const unidade = ROTULOS[chave]?.unidade;
  const texto = formatarDecimal(valor);
  return unidade === undefined ? texto : `${texto} ${unidade}`;
}
export function evidenciasEmTexto(evidencias: Readonly<Record<string, Evidencia>>): string {
  return Object.entries(evidencias)
    .map(([chave, valor]) => `${rotuloDaEvidencia(chave)}: ${textoDaEvidencia(chave, valor)}`)
    .join("; ");
}
