import { CHAVES, ESCOPO, PADROES, VALIDADORES, type ChaveBusca, type Rota } from "./busca";
export type AvisoBusca = { parametro: ChaveBusca; rotulo: string; padrao: string };
const ROTULOS: Record<ChaveBusca, string> = {
  ano: "ano",
  ref: "referência",
  tier: "tier",
  ind: "indicador",
  janela: "janela",
  meta: "meta",
  cambio: "câmbio",
  ice: "ICE",
  micro: "microrregião",
  area_min: "área mínima",
  ordem: "ordem",
  pagina: "página",
  uf: "UF",
  periodo: "período",
};
export function parseBusca(texto: string): Record<string, string> {
  const params = new URLSearchParams(texto.startsWith("?") ? texto.slice(1) : texto);
  const resultado: Record<string, string> = {};
  for (const [chave, valor] of params) {
    if (!(chave in resultado)) resultado[chave] = valor;
  }
  return resultado;
}
export function stringifyBusca(busca: Readonly<Record<string, unknown>>): string {
  const params = new URLSearchParams();
  for (const [chave, valor] of Object.entries(busca)) {
    if (valor !== undefined && valor !== null) params.append(chave, String(valor));
  }
  const texto = params.toString();
  return texto === "" ? "" : `?${texto}`;
}
export function serializarBusca(busca: Readonly<Record<string, unknown>>): Record<string, string> {
  const resultado: Record<string, string> = {};
  for (const chave of Object.keys(busca).sort()) {
    const valor = busca[chave];
    if (valor === undefined || valor === null) continue;
    const padrao = (PADROES as Record<string, unknown>)[chave];
    if (padrao !== undefined && String(padrao) === String(valor)) continue;
    resultado[chave] = String(valor);
  }
  return resultado;
}
export function stringifyBuscaCanonica(busca: Readonly<Record<string, unknown>>): string {
  return stringifyBusca(serializarBusca(busca));
}
export function avisosDeBusca(
  brutoDaUrl: string | Readonly<Record<string, string>>,
  rota: Rota,
): AvisoBusca[] {
  const bruto = typeof brutoDaUrl === "string" ? parseBusca(brutoDaUrl) : brutoDaUrl;
  const avisos: AvisoBusca[] = [];
  for (const chave of CHAVES) {
    if (!(ESCOPO[rota] as readonly ChaveBusca[]).includes(chave)) continue;
    const valor = bruto[chave];
    if (valor === undefined || VALIDADORES[chave].safeParse(valor).success) continue;
    const padrao = PADROES[chave];
    avisos.push({
      parametro: chave,
      rotulo: ROTULOS[chave],
      padrao: padrao === undefined ? "sem filtro" : String(padrao),
    });
  }
  return avisos;
}
