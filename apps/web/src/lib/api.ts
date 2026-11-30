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

export async function buscarProducaoUF(sigla: string, ano: number): Promise<ProducaoUF> {
  return consultarApi<ProducaoUF>(
    `/api/v1/uf/${encodeURIComponent(sigla)}/producao?ano=${encodeURIComponent(String(ano))}`,
  );
}

export async function buscarInsights(territorio: string, ano: number): Promise<InsightsResposta> {
  const params = new URLSearchParams({ territorio, ano: String(ano), ref: "grupo" });
  return consultarApi<InsightsResposta>(`/api/v1/insights?${params}`);
}

async function consultarApi<T>(url: string): Promise<T> {
  const resposta = await fetch(url);
  if (!resposta.ok) {
    const corpo = (await resposta.json().catch(() => null)) as Partial<ErroResposta> | null;
    const mensagem =
      typeof corpo?.detail === "string" ? corpo.detail : "Não foi possível carregar os dados.";
    throw new ErroApi(resposta.status, mensagem);
  }
  return (await resposta.json()) as T;
}
