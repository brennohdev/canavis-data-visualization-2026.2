export interface PontoFaixa {
  ano: number;
  valor: number | null;
}
export interface FaixaOscilacao {
  nivel: readonly PontoFaixa[];
  amplitude: number;
}
export function faixaDeOscilacao(
  nivel: readonly PontoFaixa[] | undefined,
  oscilacao: readonly PontoFaixa[] | undefined,
): FaixaOscilacao | undefined {
  if (nivel === undefined || oscilacao === undefined) return undefined;
  const tamanhos = oscilacao.flatMap((ponto) => (ponto.valor === null ? [] : [Math.abs(ponto.valor)]));
  if (tamanhos.length === 0 || !nivel.some((ponto) => ponto.valor !== null)) return undefined;
  const amplitude = tamanhos.reduce((soma, tamanho) => soma + tamanho, 0) / tamanhos.length;
  return {
    nivel: nivel.map((ponto) => ({ ano: ponto.ano, valor: ponto.valor })),
    amplitude,
  };
}
