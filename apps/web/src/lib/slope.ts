export interface ParDeAnos {
  id: string;
  rotulo: string;
  nome: string;
  inicio: number | null;
  fim: number | null;
}

export type Movimento = "ganhou" | "perdeu" | "manteve";

export interface LinhaDePosicao extends ParDeAnos {
  posicaoInicio: number | null;
  posicaoFim: number | null;
  movimento: Movimento | null;
}

function posicoes(valores: readonly (number | null)[]): (number | null)[] {
  const ordenados = valores
    .filter((valor): valor is number => valor !== null)
    .sort((a, b) => b - a);
  return valores.map((valor) => (valor === null ? null : ordenados.indexOf(valor) + 1));
}

export function linhasDePosicao(pares: readonly ParDeAnos[]): LinhaDePosicao[] {
  const posicaoInicio = posicoes(pares.map((par) => par.inicio));
  const posicaoFim = posicoes(pares.map((par) => par.fim));
  return pares.map((par, indice) => {
    const antes = posicaoInicio[indice] ?? null;
    const depois = posicaoFim[indice] ?? null;
    const movimento: Movimento | null =
      antes === null || depois === null
        ? null
        : depois < antes
          ? "ganhou"
          : depois > antes
            ? "perdeu"
            : "manteve";
    return { ...par, posicaoInicio: antes, posicaoFim: depois, movimento };
  });
}

export function espalharRotulos(valores: readonly number[], lacuna: number): number[] {
  const ordem = valores.map((valor, indice) => ({ valor, indice })).sort((a, b) => b.valor - a.valor);
  const ajustados = ordem.map((item) => item.valor);
  for (let i = 1; i < ajustados.length; i += 1) {
    const anterior = ajustados[i - 1] ?? 0;
    ajustados[i] = Math.min(ajustados[i] ?? 0, anterior - lacuna);
  }
  const deslocamento =
    ordem.length === 0
      ? 0
      : ((ordem[0]?.valor ?? 0) - (ajustados[0] ?? 0) + (ordem[ordem.length - 1]?.valor ?? 0) - (ajustados[ajustados.length - 1] ?? 0)) / 2;
  const resultado = new Array<number>(valores.length).fill(0);
  ordem.forEach((item, posicao) => {
    resultado[item.indice] = (ajustados[posicao] ?? 0) + deslocamento;
  });
  return resultado;
}

export interface ParDoGrupo {
  id: string;
  sigla: string;
  nome: string;
  tier: string | null;
}

export interface ItemDeRanking {
  territorio_id: string;
  valor: number | null;
}

export function linhasDoGrupo(
  pares: readonly ParDoGrupo[],
  tier: string | null,
  itensInicio: readonly ItemDeRanking[],
  itensFim: readonly ItemDeRanking[],
): LinhaDePosicao[] {
  if (tier === null) return [];
  const inicio = new Map(itensInicio.map((item) => [item.territorio_id, item.valor]));
  const fim = new Map(itensFim.map((item) => [item.territorio_id, item.valor]));
  const linhas = linhasDePosicao(
    pares
      .filter((par) => par.tier === tier)
      .map((par) => ({
        id: par.id,
        rotulo: par.sigla,
        nome: par.nome,
        inicio: inicio.get(par.id) ?? null,
        fim: fim.get(par.id) ?? null,
      })),
  );
  return [...linhas].sort(
    (a, b) => (b.fim ?? Number.NEGATIVE_INFINITY) - (a.fim ?? Number.NEGATIVE_INFINITY),
  );
}
