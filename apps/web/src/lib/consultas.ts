import { keepPreviousData, useQueries, useQuery, useQueryClient, type Query } from "@tanstack/react-query";
import {
  buscarInsights,
  buscarMalha,
  buscarMetodologia,
  buscarSugestaoMunicipios,
  buscarSugestaoPanorama,
  buscarSugestaoPrioridades,
  buscarPrioridades,
  buscarSimulacao,
  type ParametrosSimulacao,
  buscarMunicipios,
  buscarPanorama,
  buscarRanking,
  buscarSensibilidadeMix,
  buscarSerie,
  buscarTendencias,
  buscarTerritorios,
  type RankingResposta,
} from "@/lib/api";
import type { components } from "@/lib/api-tipos";
type Esquemas = components["schemas"];
export function usePanorama(territorio: string, ano: number) {
  return useQuery({
    queryKey: ["panorama", territorio, ano],
    queryFn: () => buscarPanorama(territorio, ano),
    retry: false,
  });
}
export function useSerie(territorio: string, indicador: Esquemas["IndicadorSerie"]) {
  return useQuery({
    queryKey: ["serie", territorio, indicador],
    queryFn: () => buscarSerie(territorio, indicador),
    retry: false,
  });
}
export function useTendencias(
  nivel: Esquemas["Nivel"],
  uf: string,
  janela: number,
  habilitado = true,
) {
  return useQuery({
    queryKey: ["tendencias", nivel, uf, janela],
    queryFn: () => buscarTendencias(nivel, uf, janela),
    retry: false,
    enabled: habilitado,
  });
}
export function useSensibilidadeMix(uf: string, habilitado = true) {
  return useQuery({
    queryKey: ["sensibilidade-mix", uf],
    queryFn: () => buscarSensibilidadeMix(uf),
    retry: false,
    enabled: habilitado,
    staleTime: Infinity,
  });
}
export function useRanking(
  nivel: Esquemas["Nivel"],
  indicador: Esquemas["IndicadorRanking"],
  ano: number,
  uf?: string,
  habilitado = true,
) {
  return useQuery<RankingResposta>({
    queryKey: ["ranking", nivel, indicador, ano, uf],
    queryFn: () => buscarRanking(nivel, indicador, ano, uf),
    retry: false,
    enabled: habilitado,
  });
}
export function useTerritorios(nivel: Esquemas["Nivel"], uf?: string) {
  return useQuery({
    queryKey: ["territorios", nivel, uf],
    queryFn: () => buscarTerritorios(nivel, uf),
    retry: false,
    staleTime: Infinity,
  });
}
export function useMalha(nivel: Esquemas["Nivel"], uf?: string) {
  return useQuery({
    queryKey: ["malha", nivel, uf],
    queryFn: () => buscarMalha(nivel, uf),
    retry: false,
    staleTime: Infinity,
  });
}
export function useSeries(
  territorios: readonly string[],
  indicador: Esquemas["IndicadorSerie"],
  habilitado = true,
) {
  return useQueries({
    queries: territorios.map((territorio) => ({
      queryKey: ["serie", territorio, indicador],
      queryFn: () => buscarSerie(territorio, indicador),
      retry: false,
      enabled: habilitado,
    })),
  });
}
export function useInsights(territorio: string, ano: number, ref: string) {
  return useQuery({
    queryKey: ["insights", territorio, ano, ref],
    queryFn: () => buscarInsights(territorio, ano, ref),
    retry: false,
  });
}
export function useMunicipios(
  ano: number,
  ordenar: Esquemas["OrdenarMunicipios"],
  ordem: Esquemas["Ordem"],
  micro?: string,
) {
  return useQuery({
    queryKey: ["municipios", ano, ordenar, ordem, micro],
    queryFn: () => buscarMunicipios(ano, ordenar, ordem, micro),
    retry: false,
  });
}
export function useSimulacao(parametros: ParametrosSimulacao) {
  return useQuery({
    queryKey: ["simulacao", parametros],
    queryFn: () => buscarSimulacao(parametros),
    retry: false,
    placeholderData: keepPreviousData,
  });
}
export function usePrioridades(uf: string, ano: number) {
  return useQuery({
    queryKey: ["prioridades", uf, ano],
    queryFn: () => buscarPrioridades(uf, ano),
    retry: false,
  });
}
export function useMetodologia() {
  return useQuery({
    queryKey: ["metodologia"],
    queryFn: buscarMetodologia,
    retry: false,
    staleTime: Infinity,
  });
}
export function useSugestaoMunicipios(
  ano: number,
  micro: string | undefined,
  areaMin: number,
  habilitada: boolean,
) {
  return useQuery({
    queryKey: ["sugestao-municipios", ano, micro, areaMin],
    queryFn: () => buscarSugestaoMunicipios(ano, micro, areaMin),
    retry: false,
    enabled: habilitada,
  });
}
export function useSugestaoPanorama(ano: number, tier: string | undefined, habilitada: boolean) {
  return useQuery({
    queryKey: ["sugestao-panorama", ano, tier],
    queryFn: () => buscarSugestaoPanorama(ano, tier),
    retry: false,
    enabled: habilitada,
  });
}
export function useSugestaoPrioridades(uf: string, ano: number, habilitada: boolean) {
  return useQuery({
    queryKey: ["sugestao-prioridades", uf, ano],
    queryFn: () => buscarSugestaoPrioridades(uf, ano),
    retry: false,
    enabled: habilitada,
  });
}
export function useTentarDeNovo(): () => void {
  const cliente = useQueryClient();
  return () => {
    const incompleta = (consulta: Query) => consulta.state.status !== "success";
    void cliente
      .cancelQueries({
        predicate: (consulta) => incompleta(consulta) && consulta.state.fetchStatus === "fetching",
      })
      .then(() =>
        cliente.refetchQueries({ type: "active", predicate: (consulta) => incompleta(consulta) }),
      );
  };
}
