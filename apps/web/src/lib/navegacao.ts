import { useRouter, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { CHAVES, ESCOPO, validarChaves, type Busca, type Rota } from "./busca";
import { stringifyBuscaCanonica } from "./busca-url";
import { herdarBusca } from "./persistencia";
const ROTA_POR_ID: Record<string, Rota> = {
  "/": "panorama",
  "/uf/$sigla": "uf",
  "/microrregiao/$cod": "microrregiao",
  "/municipio/$cod": "municipio",
  "/municipios": "municipios",
  "/cenarios": "cenarios",
  "/mercado": "mercado",
  "/prioridades": "prioridades",
  "/metodologia": "metodologia",
};
export function useRotaAtual(): Rota {
  const id = useRouterState({ select: (s) => s.matches[s.matches.length - 1]?.routeId ?? "/" });
  return ROTA_POR_ID[id] ?? "panorama";
}
export function useNaoEncontrada(): boolean {
  return useRouterState({ select: (s) => s.matches.length <= 1 });
}
export function useBuscaAtual(): Partial<Busca> {
  const bruto = useRouterState({
    select: (s): Readonly<Record<string, unknown>> => s.matches[s.matches.length - 1]?.search ?? {},
  });
  const sigla = useRouterState({
    select: (s): string | undefined => {
      const parametros: Readonly<Record<string, unknown>> =
        s.matches[s.matches.length - 1]?.params ?? {};
      const valor = parametros.sigla;
      return typeof valor === "string" ? valor : undefined;
    },
  });
  const busca = validarChaves(CHAVES, bruto);
  const rota = useRotaAtual();
  return rota === "uf" && sigla !== undefined ? { ...busca, uf: sigla.toUpperCase() } : busca;
}

export function useDestino(destino: Rota): Partial<Busca> {
  const origem = useRotaAtual();
  return herdarBusca(useBuscaAtual(), origem, destino);
}
export function useLinkCanonico(): string {
  const caminho = useRouterState({ select: (s) => s.location.pathname });
  const busca = useBuscaAtual();
  return `${caminho}${stringifyBuscaCanonica(validarChaves(ESCOPO[useRotaAtual()], busca))}`;
}

export function useAtualizarBusca(): (
  alterar: (atual: Partial<Busca>) => Partial<Busca>,
) => void {
  const rota = useRotaAtual();
  const atual = useBuscaAtual();
  const router = useRouter();
  const caminho = useRouterState({ select: (s) => s.location.pathname });
  return (alterar) => {
    const proxima = validarChaves(ESCOPO[rota], alterar(atual));
    router.history.push(`${caminho}${stringifyBuscaCanonica(proxima)}`);
  };
}

export function useIrPara(): (destino: Rota, caminho: string) => void {
  const origem = useRotaAtual();
  const atual = useBuscaAtual();
  const router = useRouter();
  return (destino, caminho) => {
    const herdada = validarChaves(ESCOPO[destino], herdarBusca(atual, origem, destino));
    router.history.push(`${caminho}${stringifyBuscaCanonica(herdada)}`);
  };
}
export function useRolarParaAncora(pronto: boolean): void {
  const ancora = useRouterState({ select: (s) => s.location.hash });
  useEffect(() => {
    if (!pronto || ancora === "") return;
    document.getElementById(ancora)?.scrollIntoView?.();
  }, [pronto, ancora]);
}
