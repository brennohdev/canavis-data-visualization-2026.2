import { INDICADOR_DA_BUSCA } from "./definicoes";
import { ESCOPO, type Busca, type ChaveBusca, type Rota } from "./busca";
const NIVEIS_DE_LEITURA: readonly Rota[] = [
  "panorama",
  "uf",
  "microrregiao",
  "municipio",
  "municipios",
  "cenarios",
];
const CADEIA_DE_DRILL: readonly Rota[] = [
  "panorama",
  "uf",
  "microrregiao",
  "municipio",
  "municipios",
];
const COM_ANO: readonly Rota[] = [...NIVEIS_DE_LEITURA, "prioridades"];
const HIPOTESE_DE_PRODUTIVIDADE: readonly Rota[] = ["uf", "cenarios"];
const HIPOTESE_DE_MERCADO: readonly Rota[] = ["uf", "cenarios", "mercado"];
const ALVOS_DE_UF: readonly Rota[] = ["cenarios", "prioridades"];
const ORIGENS_DE_UF: readonly Rota[] = ["uf", "cenarios", "prioridades"];
type Regra = (origem: Rota, destino: Rota) => boolean;
const REGRAS: Record<ChaveBusca, Regra> = {
  ano: (_origem, destino) => COM_ANO.includes(destino),
  ref: (_origem, destino) => NIVEIS_DE_LEITURA.includes(destino),
  tier: (_origem, destino) => NIVEIS_DE_LEITURA.includes(destino),
  janela: (_origem, destino) => NIVEIS_DE_LEITURA.includes(destino),
  ind: (origem, destino) => CADEIA_DE_DRILL.includes(origem) && CADEIA_DE_DRILL.includes(destino),
  meta: (origem, destino) =>
    HIPOTESE_DE_PRODUTIVIDADE.includes(origem) && HIPOTESE_DE_PRODUTIVIDADE.includes(destino),
  cambio: (origem, destino) =>
    HIPOTESE_DE_MERCADO.includes(origem) && HIPOTESE_DE_MERCADO.includes(destino),
  ice: (origem, destino) =>
    HIPOTESE_DE_MERCADO.includes(origem) && HIPOTESE_DE_MERCADO.includes(destino),
  micro: (origem, destino) => origem === destino,
  area_min: (origem, destino) => origem === destino,
  ordem: (origem, destino) => origem === destino,
  pagina: (origem, destino) => origem === destino,
  periodo: (origem, destino) => origem === destino,
  uf: (origem, destino) => ORIGENS_DE_UF.includes(origem) && ALVOS_DE_UF.includes(destino),
};
export function persiste(chave: ChaveBusca, origem: Rota, destino: Rota): boolean {
  return (ESCOPO[destino] as readonly ChaveBusca[]).includes(chave) && REGRAS[chave](origem, destino);
}
export function herdarBusca(
  atual: Readonly<Partial<Busca>>,
  origem: Rota,
  destino: Rota,
): Partial<Busca> {
  const herdada: Record<string, unknown> = {};
  for (const chave of Object.keys(atual) as ChaveBusca[]) {
    const valor = atual[chave];
    if (valor !== undefined && persiste(chave, origem, destino)) herdada[chave] = valor;
  }
  return herdada as Partial<Busca>;
}
export function ancoraDeIndicador(atual: Readonly<Partial<Busca>>, destino: Rota): string | undefined {
  return destino === "metodologia" && atual.ind !== undefined ? INDICADOR_DA_BUSCA[atual.ind] : undefined;
}
export function resetarAoTrocarAno(busca: Readonly<Partial<Busca>>): Partial<Busca> {
  const resultado: Record<string, unknown> = { ...busca };
  delete resultado.micro;
  delete resultado.pagina;
  return resultado as Partial<Busca>;
}
