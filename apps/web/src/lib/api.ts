import type { components } from "./api-tipos";

type Esquemas = components["schemas"];

export type InsightsResposta = Esquemas["InsightsResposta"];

export type SimulacaoResposta = Esquemas["SimulacaoResposta"];
export type CenarioMeta = Esquemas["CenarioMetaResposta"];
export type CenarioPreco = Esquemas["CenarioPrecoResposta"];
export type ProducaoUF = Esquemas["ProducaoUFResposta"];
export type ErroResposta = Esquemas["ErroResposta"];
export type Saude = Esquemas["SaudeResposta"];
export type FontesResposta = Esquemas["FontesResposta"];
export type TerritoriosResposta = Esquemas["TerritoriosResposta"];
export type MalhaResposta = Esquemas["MalhaResposta"];
export type MetodologiaResposta = Esquemas["MetodologiaResposta"];
export type PanoramaResposta = Esquemas["PanoramaResposta"];
export type SerieIndicadorResposta = Esquemas["SerieIndicadorResposta"];
export type RankingResposta = Esquemas["RankingResposta"];
export type MixResposta = Esquemas["MixResposta"];
export type TendenciasResposta = Esquemas["TendenciasResposta"];
export type TendenciaTerritorio = Esquemas["TendenciaTerritorioResposta"];
export type SensibilidadeMixResposta = Esquemas["SensibilidadeMixResposta"];
export type LeituraSensibilidade = Esquemas["LeituraSensibilidadeResposta"];
export type MunicipiosResposta = Esquemas["MunicipiosResposta"];
export type SugestaoResposta = Esquemas["SugestaoResposta"];
export type SugestaoFiltro = NonNullable<SugestaoResposta["sugestao"]>;

export class ErroApi extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function pedir<T>(url: string): Promise<T> {
  const resposta = await fetch(url);
  if (!resposta.ok) {
    const corpo = (await resposta.json().catch(() => null)) as Partial<ErroResposta> | null;
    const mensagem =
      typeof corpo?.detail === "string" ? corpo.detail : "Não foi possível carregar os dados.";
    throw new ErroApi(resposta.status, mensagem);
  }
  return (await resposta.json()) as T;
}
export function buscarProducaoUF(sigla: string, ano: number): Promise<ProducaoUF> {
  return pedir<ProducaoUF>(
    `/api/v1/uf/${encodeURIComponent(sigla)}/producao?ano=${encodeURIComponent(String(ano))}`,
  );
}
export function buscarPanorama(territorio: string, ano: number): Promise<PanoramaResposta> {
  return pedir<PanoramaResposta>(
    `/api/v1/indicadores/panorama?territorio=${encodeURIComponent(territorio)}&ano=${encodeURIComponent(String(ano))}`,
  );
}
export function buscarMunicipios(
  ano: number,
  ordenar: Esquemas["OrdenarMunicipios"],
  ordem: Esquemas["Ordem"],
  micro?: string,
): Promise<MunicipiosResposta> {
  const params = new URLSearchParams({ ano: String(ano), ordenar, ordem });
  if (micro !== undefined) params.set("micro", micro);
  return pedir<MunicipiosResposta>(`/api/v1/municipios?${params}`);
}
export function buscarSerie(
  territorio: string,
  indicador: Esquemas["IndicadorSerie"],
): Promise<SerieIndicadorResposta> {
  const params = new URLSearchParams({ territorio, indicador });
  return pedir<SerieIndicadorResposta>(`/api/v1/indicadores/serie?${params}`);
}
export function buscarTendencias(
  nivel: Esquemas["Nivel"],
  uf: string,
  janela: number,
): Promise<TendenciasResposta> {
  const params = new URLSearchParams({ nivel, uf, janela: String(janela) });
  return pedir<TendenciasResposta>(`/api/v1/indicadores/tendencias?${params}`);
}
export function buscarSensibilidadeMix(uf: string): Promise<SensibilidadeMixResposta> {
  const params = new URLSearchParams({ uf });
  return pedir<SensibilidadeMixResposta>(`/api/v1/indicadores/sensibilidade-mix?${params}`);
}
export function buscarRanking(
  nivel: Esquemas["Nivel"],
  indicador: Esquemas["IndicadorRanking"],
  ano: number,
  uf?: string,
): Promise<RankingResposta> {
  const params = new URLSearchParams({
    nivel,
    indicador,
    ano: String(ano),
    limite: "100",
  });
  if (uf !== undefined) params.set("uf", uf);
  return pedir<RankingResposta>(`/api/v1/indicadores/ranking?${params}`);
}
export function buscarMalha(nivel: Esquemas["Nivel"], uf?: string): Promise<MalhaResposta> {
  const params = new URLSearchParams({ nivel });
  if (uf !== undefined) params.set("uf", uf);
  return pedir<MalhaResposta>(`/api/v1/territorios/malha?${params}`);
}
export function buscarTerritorios(
  nivel: Esquemas["Nivel"],
  uf?: string,
): Promise<TerritoriosResposta> {
  const params = new URLSearchParams({ nivel });
  if (uf !== undefined) params.set("uf", uf);
  return pedir<TerritoriosResposta>(`/api/v1/territorios?${params}`);
}
export function buscarInsights(
  territorio: string,
  ano: number,
  ref: string = "grupo",
): Promise<InsightsResposta> {
  const params = new URLSearchParams({ territorio, ano: String(ano), ref });
  return pedir<InsightsResposta>(`/api/v1/insights?${params}`);
}
export interface ParametrosSimulacao {
  uf: string;
  ano: number;
  ref: "grupo" | "selecao";
  meta?: number;
  cambio?: number;
  ice?: number;
}
export function buscarSimulacao(parametros: ParametrosSimulacao): Promise<SimulacaoResposta> {
  const params = new URLSearchParams({
    uf: parametros.uf,
    ano: String(parametros.ano),
    ref: parametros.ref,
  });
  for (const chave of ["meta", "cambio", "ice"] as const) {
    const valor = parametros[chave];
    if (valor !== undefined) params.set(chave, String(valor));
  }
  return pedir<SimulacaoResposta>(`/api/v1/cenarios/simular?${params}`);
}
export function buscarPrioridades(uf: string, ano: number): Promise<InsightsResposta> {
  const params = new URLSearchParams({ uf, ano: String(ano), n: "3", mercado: "true" });
  return pedir<InsightsResposta>(`/api/v1/prioridades?${params}`);
}
export function buscarMetodologia(): Promise<MetodologiaResposta> {
  return pedir<MetodologiaResposta>("/api/v1/metodologia");
}
export function buscarSugestaoMunicipios(
  ano: number,
  micro: string | undefined,
  areaMin: number,
): Promise<SugestaoResposta> {
  const params = new URLSearchParams({ uf: "PB", ano: String(ano), area_min: String(areaMin) });
  if (micro !== undefined) params.set("micro", micro);
  return pedir<SugestaoResposta>(`/api/v1/filtros/municipios/sugestao?${params}`);
}
export function buscarSugestaoPanorama(
  ano: number,
  tier: string | undefined,
): Promise<SugestaoResposta> {
  const params = new URLSearchParams({ ano: String(ano) });
  if (tier !== undefined) params.set("tier", tier);
  return pedir<SugestaoResposta>(`/api/v1/filtros/panorama/sugestao?${params}`);
}
export function buscarSugestaoPrioridades(uf: string, ano: number): Promise<SugestaoResposta> {
  const params = new URLSearchParams({ uf, ano: String(ano) });
  return pedir<SugestaoResposta>(`/api/v1/filtros/prioridades/sugestao?${params}`);
}
