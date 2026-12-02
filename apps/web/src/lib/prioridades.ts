import type { Rota } from "./busca";
export interface Encaminhamento {
  rotulo: string;
  acao: string;
  destino: Extract<Rota, "uf" | "cenarios" | "mercado" | "municipios" | "metodologia">;
}
const PADRAO: Encaminhamento = {
  rotulo: "Conferir o detalhe",
  acao: "Abrir a UF para ver a evidência",
  destino: "uf",
};
const POR_REGRA: Record<string, Encaminhamento> = {
  R05: { rotulo: "Distância da referência", acao: "Conferir a série e a referência usada", destino: "uf" },
  R06: { rotulo: "Variação do ano", acao: "Ver a série e checar se é um ponto isolado", destino: "uf" },
  R07: { rotulo: "Tendências diferentes", acao: "Comparar as janelas de 5 e 10 anos", destino: "uf" },
  R08: { rotulo: "Meta", acao: "Simular outras metas", destino: "cenarios" },
  R09: { rotulo: "Diferença entre microrregiões", acao: "Abrir as microrregiões e comparar", destino: "uf" },
  R10: { rotulo: "Mix açúcar e etanol", acao: "Conferir o mix da safra na UF", destino: "uf" },
  R11: { rotulo: "Açúcar em reais", acao: "Conferir câmbio e ICE", destino: "mercado" },
  R13: { rotulo: "Revisão de área e tratos", acao: "Abrir a UF e confirmar a área colhida", destino: "uf" },
  R14: { rotulo: "Pergunta ao comercial", acao: "Levar a pergunta à reunião com o comercial", destino: "mercado" },
  R15: { rotulo: "Mercado internacional", acao: "Ver o balanço por país", destino: "mercado" },
  R16: { rotulo: "Divisão exploratória", acao: "Ver a série com a divisão exploratória", destino: "uf" },
};
export function encaminhamentoDa(regra: string): Encaminhamento {
  return POR_REGRA[regra] ?? PADRAO;
}
export const ORIENTACAO_DA_RECUSA =
  "Escolha outro ano ou veja de onde vêm os dados e quais são os limites.";
