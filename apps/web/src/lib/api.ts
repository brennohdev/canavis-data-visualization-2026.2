import type { components } from "./api-tipos";

type Esquemas = components["schemas"];

export type InsightsResposta = Esquemas["InsightsResposta"];

export type ProducaoUF = Esquemas["ProducaoUFResposta"];
export type ErroResposta = Esquemas["ErroResposta"];
export type Saude = Esquemas["SaudeResposta"];
export type FontesResposta = Esquemas["FontesResposta"];
export type TerritoriosResposta = Esquemas["TerritoriosResposta"];
export type MetodologiaResposta = Esquemas["MetodologiaResposta"];
export type PanoramaResposta = Esquemas["PanoramaResposta"];
export type SerieIndicadorResposta = Esquemas["SerieIndicadorResposta"];
export type RankingResposta = Esquemas["RankingResposta"];
export type MixResposta = Esquemas["MixResposta"];
export type MunicipiosResposta = Esquemas["MunicipiosResposta"];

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
): Promise<MunicipiosResposta> {
  return pedir<MunicipiosResposta>(
    `/api/v1/municipios?ano=${encodeURIComponent(String(ano))}&ordenar=${encodeURIComponent(ordenar)}&ordem=${encodeURIComponent(ordem)}`,
  );
}
export function buscarInsights(territorio: string, ano: number): Promise<InsightsResposta> {
  const params = new URLSearchParams({ territorio, ano: String(ano), ref: "grupo" });
  return pedir<InsightsResposta>(`/api/v1/insights?${params}`);
}
