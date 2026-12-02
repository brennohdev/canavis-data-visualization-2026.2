import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  buscarInsights,
  buscarPrioridades,
  buscarSimulacao,
  type ParametrosSimulacao,
  buscarMunicipios,
  buscarPanorama,
  buscarRanking,
  buscarSerie,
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
export function useRanking(
  nivel: Esquemas["Nivel"],
  indicador: Esquemas["IndicadorRanking"],
  ano: number,
  uf?: string,
) {
  return useQuery<RankingResposta>({
    queryKey: ["ranking", nivel, indicador, ano, uf],
    queryFn: () => buscarRanking(nivel, indicador, ano, uf),
    retry: false,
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
