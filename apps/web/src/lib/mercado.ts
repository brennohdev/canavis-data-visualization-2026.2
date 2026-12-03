import type { Periodo } from "./busca";
import type {
  AgregacaoMercado,
  FonteMercado,
  MercadoResposta,
  PontoMercado,
  SerieMercado,
} from "./api-mercado";
import { formatarDecimal, formatarInteiro } from "./formato";
export const US_CENTAVOS_LIBRA_PARA_US_TONELADA = 22.0462;
export const PAISES_PADRAO = ["br", "in", "th", "cn"] as const;
export const ROTULO_PAIS: Record<string, string> = {
  br: "Brasil",
  in: "Índia",
  th: "Tailândia",
  cn: "China",
  ue: "União Europeia",
  us: "Estados Unidos",
};
export const ATRIBUTOS_PADRAO = [
  { id: "producao", rotulo: "Produção" },
  { id: "exportacoes", rotulo: "Exportações" },
] as const;
export type EstadoFonte = "ao_vivo" | "snapshot" | "fora";
const duasCasas = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const umaCasa = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  signDisplay: "exceptZero",
});
export function desdeDoPeriodo(periodo: Periodo, hoje: Date): string {
  const meses = periodo === "3m" ? 3 : periodo === "12m" ? 12 : 60;
  const total = hoje.getFullYear() * 12 + hoje.getMonth() - meses;
  const ano = Math.floor(total / 12);
  const mes = total % 12;
  const ultimoDia = new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate();
  const dia = Math.min(hoje.getDate(), ultimoDia);
  return `${ano}-${String(mes + 1).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}
export function agregacaoDoPeriodo(periodo: Periodo): AgregacaoMercado {
  return periodo === "5a" ? "mensal" : "bruta";
}
export function formatarData(iso: string): string {
  const [ano, mes, dia] = iso.slice(0, 10).split("-");
  return `${dia}/${mes}/${ano}`;
}
const DESLOCAMENTO_DE_BRASILIA_MS = 3 * 60 * 60 * 1000;
export function formatarInstante(iso: string): string {
  if (iso.length <= 10) return formatarData(iso);
  return formatarData(new Date(Date.parse(iso) - DESLOCAMENTO_DE_BRASILIA_MS).toISOString());
}
export function formatarReais(valor: number): string {
  return `R$ ${duasCasas.format(valor)}`;
}
export function formatarReaisPorTonelada(valor: number): string {
  return `R$ ${formatarInteiro(valor)}/t`;
}
export function formatarCentavosPorLibra(valor: number): string {
  return `${duasCasas.format(valor)} US¢/lb`;
}
export function formatarVariacao(percentual: number): string {
  return `${umaCasa.format(percentual)} %`;
}
export function estadoDaFonte(fonte: FonteMercado): EstadoFonte {
  if (fonte.status !== "ok") return "fora";
  return fonte.origem === "ao_vivo" ? "ao_vivo" : "snapshot";
}
export function serieDe(
  resposta: MercadoResposta | undefined,
  id: string,
): SerieMercado | undefined {
  return resposta?.series.find((serie) => serie.serie_id === id);
}
export function fonteDe(
  resposta: MercadoResposta | undefined,
  id: string,
): FonteMercado | undefined {
  return resposta?.fontes.find((fonte) => fonte.fonte_id === id);
}
export function fonteDisponivel(fonte: FonteMercado | undefined): boolean {
  return fonte !== undefined && estadoDaFonte(fonte) !== "fora";
}
export function ultimoPonto(pontos: readonly PontoMercado[]): PontoMercado | undefined {
  return pontos[pontos.length - 1];
}
export function cambioDoDia(cambio: readonly PontoMercado[], data: string): number | undefined {
  let encontrado: number | undefined;
  for (const ponto of cambio) {
    if (ponto.data > data) break;
    encontrado = ponto.valor;
  }
  return encontrado;
}
export function reaisPorTonelada(centavosPorLibra: number, cambio: number): number {
  return centavosPorLibra * US_CENTAVOS_LIBRA_PARA_US_TONELADA * cambio;
}
export function iceEmReais(
  ice: readonly PontoMercado[],
  cambio: readonly PontoMercado[],
): PontoMercado[] {
  const resultado: PontoMercado[] = [];
  let indice = 0;
  let vigente: number | undefined;
  for (const ponto of ice) {
    while (indice < cambio.length && (cambio[indice]?.data ?? "") <= ponto.data) {
      vigente = cambio[indice]?.valor;
      indice += 1;
    }
    if (vigente !== undefined) {
      resultado.push({ data: ponto.data, valor: reaisPorTonelada(ponto.valor, vigente) });
    }
  }
  return resultado;
}
export function posicaoLiquida(
  compras: readonly PontoMercado[],
  vendas: readonly PontoMercado[],
): PontoMercado[] {
  const porData = new Map(vendas.map((ponto) => [ponto.data, ponto.valor]));
  const resultado: PontoMercado[] = [];
  for (const ponto of compras) {
    const venda = porData.get(ponto.data);
    if (venda !== undefined) resultado.push({ data: ponto.data, valor: ponto.valor - venda });
  }
  return resultado;
}
export function variacaoPercentual(inicio: number, fim: number): number | undefined {
  return inicio === 0 ? undefined : ((fim - inicio) / inicio) * 100;
}
export interface BarraPais {
  rotulo: string;
  valor: number;
  destaque: boolean;
}
export interface BarrasDoAtributo {
  atributo: string;
  rotulo: string;
  ano: number | undefined;
  barras: BarraPais[];
}
export function barrasPorPais(
  resposta: MercadoResposta | undefined,
  paises: readonly string[],
  atributos: readonly { id: string; rotulo: string }[],
): BarrasDoAtributo[] {
  return atributos.map(({ id, rotulo }) => {
    const barras: BarraPais[] = [];
    let ano: number | undefined;
    for (const pais of paises) {
      const ultimo = ultimoPonto(serieDe(resposta, `psd_${pais}_${id}`)?.pontos ?? []);
      if (ultimo === undefined) continue;
      ano = Math.max(ano ?? 0, Number(ultimo.data.slice(0, 4)));
      barras.push({ rotulo: ROTULO_PAIS[pais] ?? pais, valor: ultimo.valor, destaque: pais === "br" });
    }
    return {
      atributo: id,
      rotulo,
      ano,
      barras: barras.sort((a, b) => b.valor - a.valor),
    };
  });
}
export function textoDefasagem(fonte: FonteMercado): string {
  const ate = fonte.dado_ate === null ? "sem data de dado" : `dado até ${formatarData(fonte.dado_ate)}`;
  const dias =
    fonte.defasagem_dias === null
      ? "atraso não informado"
      : `${formatarInteiro(fonte.defasagem_dias)} ${fonte.defasagem_dias === 1 ? "dia" : "dias"} de atraso`;
  return `${ate}, ${dias}`;
}
export interface DadosDaLeitura {
  cambio?: PontoMercado;
  ice?: PontoMercado;
  reais: readonly PontoMercado[];
  fonteIce?: FonteMercado;
  fonteCambio?: FonteMercado;
}
export function textoDeLeitura({ cambio, ice, reais, fonteIce, fonteCambio }: DadosDaLeitura): string {
  const partes: string[] = [];
  const primeiro = reais[0];
  const ultimo = ultimoPonto(reais);
  if (ice !== undefined && fonteIce !== undefined) {
    partes.push(
      `Em ${formatarData(ice.data)}, o açúcar nº 11 da ICE estava em ${formatarCentavosPorLibra(ice.valor)} (${fonteIce.nome}).`,
    );
  }
  if (cambio !== undefined && fonteCambio !== undefined) {
    partes.push(
      `Em ${formatarData(cambio.data)}, a PTAX de venda estava em ${formatarReais(cambio.valor)} por dólar (${fonteCambio.nome}).`,
    );
  }
  if (primeiro !== undefined && ultimo !== undefined && primeiro.data !== ultimo.data) {
    const variacao = variacaoPercentual(primeiro.valor, ultimo.valor);
    partes.push(
      `O açúcar convertido para reais foi de ${formatarReaisPorTonelada(primeiro.valor)} em ${formatarData(primeiro.data)} para ${formatarReaisPorTonelada(ultimo.valor)} em ${formatarData(ultimo.data)}${variacao === undefined ? "" : ` (${formatarVariacao(variacao)})`}.`,
    );
  }
  return partes.join(" ");
}
export function textoCenario(ice: number, cambio: number): string {
  return `${formatarDecimal(ice)} US¢/lb com câmbio de ${formatarReais(cambio)} dá ${formatarReaisPorTonelada(reaisPorTonelada(ice, cambio))}`;
}

const PERIODO_POR_EXTENSO: Record<Periodo, string> = {
  "3m": "nos últimos 3 meses",
  "12m": "nos últimos 12 meses",
  "5a": "nos últimos 5 anos",
};

const umaCasaSemSinal = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export function variacaoDaSerie(pontos: readonly PontoMercado[]): number | undefined {
  const primeiro = pontos[0];
  const ultimo = ultimoPonto(pontos);
  if (primeiro === undefined || ultimo === undefined || primeiro.data === ultimo.data) {
    return undefined;
  }
  return variacaoPercentual(primeiro.valor, ultimo.valor);
}

export function tituloDoRecorte(reais: readonly PontoMercado[], periodo: Periodo): string {
  const variacao = variacaoDaSerie(reais);
  if (variacao === undefined) return "Mercado internacional do açúcar";
  const recorte = PERIODO_POR_EXTENSO[periodo];
  const magnitude = umaCasaSemSinal.format(Math.abs(variacao));
  if (magnitude === umaCasaSemSinal.format(0)) {
    return `O açúcar em reais ficou estável ${recorte}`;
  }
  return `O açúcar em reais ${variacao > 0 ? "subiu" : "caiu"} ${magnitude} % ${recorte}`;
}
