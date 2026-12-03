import type { AreaMapa } from "@/components/ui/grafico-mapa";
import { formatarProdutividade } from "@/lib/formato";

export const CORTES_PRODUTIVIDADE = [40, 50, 60, 70, 80] as const;

export type ClasseDaRampa = 1 | 2 | 3 | 4 | 5 | 6;

export function classeDaRampa(valor: number, cortes: readonly number[]): ClasseDaRampa {
  const passados = cortes.filter((corte) => valor >= corte).length;
  return (Math.min(passados, 5) + 1) as ClasseDaRampa;
}

export function rotulosDaRampa(cortes: readonly number[]): string[] {
  const primeiro = cortes[0];
  const ultimo = cortes[cortes.length - 1];
  if (primeiro === undefined || ultimo === undefined) return [];
  return [
    `menos de ${primeiro}`,
    ...cortes.slice(0, -1).map((corte, indice) => `${corte} a ${cortes[indice + 1]}`),
    `${ultimo} ou mais`,
  ];
}

export interface ItemDoMapa {
  territorio_id: string;
  nome: string;
  valor: number | null;
  situacao: string;
}

export interface ConfiguracaoDoMapa {
  destaque?: string;
  nomeCurto: (nome: string) => string;
  rotuloNoMapa?: (id: string, nome: string) => string | undefined;
}

export function textoDaProdutividade(valor: number | null, situacao: string): string {
  if (valor !== null) return formatarProdutividade(valor);
  return situacao === "sem_producao" ? "sem produção de cana" : "sem informação";
}

export function areasDoMapa(
  malha: readonly { territorio_id: string; geometria: Record<string, unknown> }[],
  itens: readonly ItemDoMapa[],
  configuracao: ConfiguracaoDoMapa,
): AreaMapa[] {
  const porId = new Map(itens.map((item) => [item.territorio_id, item]));
  return malha.flatMap((area) => {
    const item = porId.get(area.territorio_id);
    if (item === undefined) return [];
    const nome = configuracao.nomeCurto(item.nome);
    return [
      {
        id: area.territorio_id,
        rotulo: nome,
        rotuloNoMapa: configuracao.rotuloNoMapa?.(area.territorio_id, nome),
        valor: item.valor,
        texto: textoDaProdutividade(item.valor, item.situacao),
        geometria: area.geometria,
        destaque: area.territorio_id === configuracao.destaque,
        semProducao: item.valor === null && item.situacao === "sem_producao",
      },
    ];
  });
}
