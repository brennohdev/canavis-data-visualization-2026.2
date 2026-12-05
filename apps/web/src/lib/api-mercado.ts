import { ErroApi, type ErroResposta } from "./api";
import type { components } from "./api-tipos";
type Esquemas = components["schemas"];
export type MercadoResposta = Esquemas["MercadoResposta"];
export type FonteMercado = Esquemas["FonteResposta"];
export type SerieMercado = Esquemas["SerieResposta"];
export type PontoMercado = Esquemas["PontoResposta"];
export type AgregacaoMercado = "bruta" | "mensal" | "safra";
async function pedir(caminho: string, parametros: Record<string, string | undefined>) {
  const consulta = new URLSearchParams();
  for (const [chave, valor] of Object.entries(parametros)) {
    if (valor !== undefined) consulta.set(chave, valor);
  }
  const texto = consulta.toString();
  const resposta = await fetch(`/api/v1/mercado/${caminho}${texto === "" ? "" : `?${texto}`}`);
  if (!resposta.ok) {
    const corpo = (await resposta.json().catch(() => null)) as Partial<ErroResposta> | null;
    const mensagem =
      typeof corpo?.detail === "string" ? corpo.detail : "Não foi possível carregar os dados.";
    throw new ErroApi(resposta.status, mensagem);
  }
  return (await resposta.json()) as MercadoResposta;
}
export function buscarCambio(desde: string, agregacao: AgregacaoMercado) {
  return pedir("cambio", { desde, agregacao });
}
export function buscarAcucar(desde: string, agregacao: AgregacaoMercado) {
  return pedir("acucar", { desde, agregacao });
}
export function buscarPaises(desde?: string) {
  return pedir("paises", { desde });
}
export function buscarCot(desde: string) {
  return pedir("cot", { desde });
}
