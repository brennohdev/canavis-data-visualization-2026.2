import { describe, expect, it } from "vitest";
import type { Busca, ChaveBusca, Rota } from "./busca";
import { ancoraDeIndicador, herdarBusca, resetarAoTrocarAno } from "./persistencia";
const VALOR: Record<ChaveBusca, Busca[ChaveBusca]> = {
  ano: 2015,
  ref: "selecao",
  tier: "media",
  ind: "mix",
  janela: 5,
  meta: 65,
  cambio: 5,
  ice: 20,
  micro: "25001",
  area_min: 100,
  ordem: "nome",
  pagina: 3,
  uf: "PB",
  periodo: "5a",
};
type Linha = [ChaveBusca, Rota, Rota, "persiste" | "reinicia"];
const MATRIZ: Linha[] = [
  ["ano", "panorama", "uf", "persiste"],
  ["ano", "uf", "microrregiao", "persiste"],
  ["ano", "microrregiao", "municipio", "persiste"],
  ["ano", "uf", "municipios", "persiste"],
  ["ano", "uf", "cenarios", "persiste"],
  ["ano", "uf", "prioridades", "persiste"],
  ["ano", "uf", "mercado", "reinicia"],
  ["ano", "uf", "metodologia", "reinicia"],
  ["ref", "panorama", "uf", "persiste"],
  ["ref", "uf", "microrregiao", "persiste"],
  ["ref", "microrregiao", "municipio", "persiste"],
  ["ref", "microrregiao", "uf", "persiste"],
  ["ref", "uf", "cenarios", "persiste"],
  ["ref", "uf", "prioridades", "reinicia"],
  ["ref", "uf", "mercado", "reinicia"],
  ["ref", "uf", "metodologia", "reinicia"],
  ["tier", "panorama", "uf", "persiste"],
  ["tier", "uf", "microrregiao", "persiste"],
  ["tier", "microrregiao", "uf", "persiste"],
  ["tier", "uf", "cenarios", "persiste"],
  ["tier", "uf", "prioridades", "reinicia"],
  ["tier", "uf", "mercado", "reinicia"],
  ["tier", "uf", "metodologia", "reinicia"],
  ["janela", "panorama", "uf", "persiste"],
  ["janela", "uf", "microrregiao", "persiste"],
  ["janela", "microrregiao", "municipio", "persiste"],
  ["janela", "uf", "cenarios", "persiste"],
  ["janela", "uf", "prioridades", "reinicia"],
  ["janela", "uf", "mercado", "reinicia"],
  ["janela", "uf", "metodologia", "reinicia"],
  ["ind", "panorama", "uf", "persiste"],
  ["ind", "uf", "microrregiao", "persiste"],
  ["ind", "microrregiao", "municipio", "persiste"],
  ["ind", "uf", "municipios", "persiste"],
  ["ind", "uf", "cenarios", "reinicia"],
  ["ind", "uf", "mercado", "reinicia"],
  ["ind", "uf", "prioridades", "reinicia"],
  ["ind", "uf", "metodologia", "reinicia"],
  ["meta", "uf", "cenarios", "persiste"],
  ["meta", "cenarios", "uf", "persiste"],
  ["meta", "uf", "panorama", "reinicia"],
  ["meta", "uf", "microrregiao", "reinicia"],
  ["meta", "uf", "mercado", "reinicia"],
  ["meta", "uf", "metodologia", "reinicia"],
  ["cambio", "uf", "cenarios", "persiste"],
  ["cambio", "cenarios", "mercado", "persiste"],
  ["cambio", "uf", "mercado", "persiste"],
  ["cambio", "mercado", "cenarios", "persiste"],
  ["cambio", "uf", "panorama", "reinicia"],
  ["cambio", "uf", "metodologia", "reinicia"],
  ["ice", "uf", "cenarios", "persiste"],
  ["ice", "cenarios", "mercado", "persiste"],
  ["ice", "uf", "mercado", "persiste"],
  ["ice", "mercado", "cenarios", "persiste"],
  ["ice", "uf", "panorama", "reinicia"],
  ["ice", "uf", "metodologia", "reinicia"],
  ["micro", "municipios", "municipios", "persiste"],
  ["micro", "municipios", "microrregiao", "reinicia"],
  ["micro", "municipios", "municipio", "reinicia"],
  ["micro", "municipios", "uf", "reinicia"],
  ["micro", "municipios", "cenarios", "reinicia"],
  ["micro", "municipios", "mercado", "reinicia"],
  ["micro", "municipios", "metodologia", "reinicia"],
  ["area_min", "municipios", "municipios", "persiste"],
  ["area_min", "municipios", "uf", "reinicia"],
  ["area_min", "municipios", "microrregiao", "reinicia"],
  ["area_min", "municipios", "cenarios", "reinicia"],
  ["area_min", "municipios", "mercado", "reinicia"],
  ["area_min", "municipios", "metodologia", "reinicia"],
  ["ordem", "municipios", "municipios", "persiste"],
  ["ordem", "municipios", "uf", "reinicia"],
  ["ordem", "municipios", "municipio", "reinicia"],
  ["ordem", "municipios", "cenarios", "reinicia"],
  ["ordem", "municipios", "mercado", "reinicia"],
  ["ordem", "municipios", "metodologia", "reinicia"],
  ["pagina", "municipios", "municipios", "persiste"],
  ["pagina", "municipios", "uf", "reinicia"],
  ["pagina", "municipios", "microrregiao", "reinicia"],
  ["pagina", "municipios", "cenarios", "reinicia"],
  ["pagina", "municipios", "mercado", "reinicia"],
  ["pagina", "municipios", "metodologia", "reinicia"],
  ["periodo", "mercado", "mercado", "persiste"],
  ["periodo", "mercado", "cenarios", "reinicia"],
  ["periodo", "mercado", "uf", "reinicia"],
  ["periodo", "mercado", "metodologia", "reinicia"],
  ["periodo", "uf", "mercado", "reinicia"],
  ["uf", "uf", "cenarios", "persiste"],
  ["uf", "uf", "prioridades", "persiste"],
  ["uf", "cenarios", "prioridades", "persiste"],
  ["uf", "uf", "panorama", "reinicia"],
  ["uf", "uf", "mercado", "reinicia"],
  ["uf", "uf", "metodologia", "reinicia"],
];
describe("persistência de filtros entre rotas", () => {
  it.each(MATRIZ)("%s de %s para %s: %s", (chave, origem, destino, esperado) => {
    const herdada = herdarBusca({ [chave]: VALOR[chave] }, origem, destino);
    if (esperado === "persiste") expect(herdada).toEqual({ [chave]: VALOR[chave] });
    else expect(herdada).toEqual({});
  });
  it("ref some em micro mas volta ao retornar", () => {
    const naUF = { ref: "selecao" } as const;
    const naMicro = herdarBusca(naUF, "uf", "microrregiao");
    expect(naMicro).toEqual({ ref: "selecao" });
    expect(herdarBusca(naMicro, "microrregiao", "uf")).toEqual({ ref: "selecao" });
  });
  it("ind vira âncora só em metodologia", () => {
    expect(ancoraDeIndicador({ ind: "mix" }, "metodologia")).toBe("share_atr_acucar");
    expect(ancoraDeIndicador({ ind: "produtividade" }, "metodologia")).toBe("produtividade_ponderada");
    expect(ancoraDeIndicador({ ind: "mix" }, "uf")).toBeUndefined();
    expect(ancoraDeIndicador({}, "metodologia")).toBeUndefined();
  });
  it("resetarAoTrocarAno zera micro e pagina e mantém o resto", () => {
    expect(resetarAoTrocarAno({ ano: 2020, micro: "25001", pagina: 4, ordem: "nome" })).toEqual({
      ano: 2020,
      ordem: "nome",
    });
  });
});
