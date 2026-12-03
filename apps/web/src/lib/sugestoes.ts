import type { SugestaoFiltro } from "./api";
import type { Busca } from "./busca";
import { formatarHectares, formatarInteiro } from "./formato";
import { resetarAoTrocarAno } from "./persistencia";

export type TelaComSugestao = "municipios" | "panorama" | "prioridades";

export interface ContextoDaSugestao {
  tela: TelaComSugestao;
  areaMin?: number;
}

export interface SugestaoDescrita {
  texto: string;
  acao: string;
  alterar: (atual: Partial<Busca>) => Partial<Busca>;
}

const UNIDADE_POR_TELA: Record<TelaComSugestao, readonly [string, string]> = {
  municipios: ["município", "municípios"],
  panorama: ["UF na comparação", "UFs na comparação"],
  prioridades: ["caso para levar à reunião", "casos para levar à reunião"],
};

function contagem(n: number, tela: TelaComSugestao): string {
  const [singular, plural] = UNIDADE_POR_TELA[tela];
  return `${formatarInteiro(n)} ${n === 1 ? singular : plural}`;
}

export function descreverSugestao(
  achado: SugestaoFiltro,
  { tela, areaMin = 0 }: ContextoDaSugestao,
): SugestaoDescrita {
  const total = contagem(achado.resultados, tela);
  switch (achado.filtro) {
    case "area_min":
      return {
        texto: `Sem a área mínima de ${formatarHectares(areaMin)}, há ${total}.`,
        acao: "Remover a área mínima",
        alterar: (atual) => ({ ...atual, area_min: undefined, pagina: 1 }),
      };
    case "micro":
      return {
        texto: `Sem o filtro de microrregião, há ${total}.`,
        acao: "Ver a Paraíba inteira",
        alterar: (atual) => ({ ...atual, micro: undefined, pagina: 1 }),
      };
    case "tier":
      return {
        texto: `Sem o filtro de porte, há ${total}.`,
        acao: "Remover o filtro de porte",
        alterar: (atual) => ({ ...atual, tier: undefined }),
      };
    case "ano":
      return {
        texto: `Em ${achado.valor}, há ${total}.`,
        acao: `Ver ${achado.valor}`,
        alterar: (atual) => resetarAoTrocarAno({ ...atual, ano: Number(achado.valor) }),
      };
    case "uf":
      return {
        texto: `Para ${achado.valor}, há ${total} neste ano.`,
        acao: `Ver ${achado.valor}`,
        alterar: (atual) => ({ ...atual, uf: achado.valor ?? undefined }),
      };
  }
}

export interface SugestaoAplicavel {
  texto: string;
  acao: string;
  aoAplicar: () => void;
}

export function sugestaoAplicavel(
  achado: SugestaoFiltro | null | undefined,
  contexto: ContextoDaSugestao,
  atualizar: (alterar: SugestaoDescrita["alterar"]) => void,
): SugestaoAplicavel | undefined {
  if (achado === null || achado === undefined) return undefined;
  const descrita = descreverSugestao(achado, contexto);
  return {
    texto: descrita.texto,
    acao: descrita.acao,
    aoAplicar: () => atualizar(descrita.alterar),
  };
}
