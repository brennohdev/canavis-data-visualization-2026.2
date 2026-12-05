import { createMemoryHistory } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";
import {
  ANO_MAX,
  ANO_PADRAO,
  CHAVES,
  ESCOPO,
  ROTAS,
  validarBusca,
  type ChaveBusca,
  type Rota,
} from "./busca";
import { avisosDeBusca, parseBusca, serializarBusca, stringifyBusca } from "./busca-url";
import { criarRouter } from "@/router";
const NAO_PADRAO: Record<ChaveBusca, string> = {
  ano: "2015",
  ref: "selecao",
  tier: "media",
  ind: "mix",
  janela: "5",
  meta: "65.5",
  cambio: "5.2",
  ice: "20",
  micro: "25001",
  area_min: "100",
  ordem: "nome",
  pagina: "3",
  uf: "PB",
  periodo: "5a",
};
const INVALIDO: Record<ChaveBusca, string> = {
  ano: "abc",
  ref: "x",
  tier: "gigante",
  ind: "z",
  janela: "7",
  meta: "0",
  cambio: "21",
  ice: "101",
  micro: "123",
  area_min: "-1",
  ordem: "q",
  pagina: "0",
  uf: "pb",
  periodo: "9x",
};
const CAMINHOS: Record<Rota, string> = {
  panorama: "/",
  uf: "/uf/PB",
  microrregiao: "/microrregiao/25001",
  municipio: "/municipio/2507507",
  municipios: "/municipios",
  cenarios: "/cenarios",
  mercado: "/mercado",
  prioridades: "/prioridades",
  metodologia: "/metodologia",
};
function escopoComValor(rota: Rota, valores: Record<ChaveBusca, string>) {
  return Object.fromEntries(ESCOPO[rota].map((chave) => [chave, valores[chave]]));
}
function ultimaBusca(router: ReturnType<typeof criarRouter>) {
  return router.state.matches[router.state.matches.length - 1]?.search;
}
describe("ida e volta da busca", () => {
  it("cobre os 14 parâmetros em alguma rota", () => {
    const cobertos = new Set(ROTAS.flatMap((rota) => ESCOPO[rota] as readonly ChaveBusca[]));
    expect([...cobertos].sort()).toEqual([...CHAVES].sort());
    expect(CHAVES).toHaveLength(14);
  });
  it.each(ROTAS)("parse, serialize, parse devolve o mesmo objeto em %s", (rota) => {
    const original = validarBusca(rota, escopoComValor(rota, NAO_PADRAO));
    expect(Object.keys(original).sort()).toEqual([...ESCOPO[rota]].sort());
    const texto = stringifyBusca(serializarBusca(original));
    const volta = validarBusca(rota, parseBusca(texto));
    expect(volta).toEqual(original);
    expect(stringifyBusca(serializarBusca(volta))).toBe(texto);
  });
  it.each(ROTAS)("cada parâmetro de %s sobrevive sozinho à ida e volta", (rota) => {
    for (const chave of ESCOPO[rota]) {
      const original: Record<string, unknown> = validarBusca(rota, { [chave]: NAO_PADRAO[chave] });
      const volta: Record<string, unknown> = validarBusca(
        rota,
        parseBusca(stringifyBusca(serializarBusca(original))),
      );
      expect(volta).toEqual(original);
      expect(String(volta[chave])).toBe(NAO_PADRAO[chave]);
    }
  });
  it.each(ROTAS)("o router mantém a URL e entrega a mesma busca em %s", async (rota) => {
    const original = validarBusca(rota, escopoComValor(rota, NAO_PADRAO));
    const texto = stringifyBusca(serializarBusca(original));
    const router = criarRouter(
      createMemoryHistory({ initialEntries: [`${CAMINHOS[rota]}${texto}`] }),
    );
    await router.load();
    expect(router.state.location.searchStr).toBe(texto);
    expect(ultimaBusca(router)).toEqual(original);
  });
});
describe("valor padrão fora da URL", () => {
  it.each(ROTAS)("omite valores padrão em %s", (rota) => {
    expect(stringifyBusca(serializarBusca(validarBusca(rota, {})))).toBe("");
  });
  it("omite só o que é igual ao padrão e ordena as chaves", () => {
    const texto = stringifyBusca(
      serializarBusca({ pagina: 2, ano: 2023, ref: "grupo", janela: 5 }),
    );
    expect(texto).toBe("?janela=5&pagina=2");
  });
  it("o router gera link sem valor padrão", async () => {
    const router = criarRouter(createMemoryHistory({ initialEntries: ["/"] }));
    await router.load();
    const local = router.buildLocation({
      to: "/uf/$sigla",
      params: { sigla: "PB" },
      search: { ano: 2023, ref: "grupo", janela: 5 },
    });
    expect(local.href).toBe("/uf/PB?janela=5");
  });
  it("ANO_PADRAO é o último ano da PAM", () => {
    expect(ANO_PADRAO).toBe(ANO_MAX);
  });
});
describe("parâmetro inválido", () => {
  it.each(ROTAS)("cai no padrão e avisa em %s", (rota) => {
    const bruto = escopoComValor(rota, INVALIDO);
    expect(validarBusca(rota, bruto)).toEqual(validarBusca(rota, {}));
    const avisos = avisosDeBusca(bruto, rota);
    expect(avisos.map((a) => a.parametro).sort()).toEqual([...ESCOPO[rota]].sort());
  });
  it("trata ano fora da faixa como inválido", () => {
    expect(validarBusca("panorama", { ano: "2024" }).ano).toBe(ANO_MAX);
    expect(avisosDeBusca("?ano=2024", "panorama")).toEqual([
      { parametro: "ano", rotulo: "ano", padrao: String(ANO_MAX) },
    ]);
  });
  it("ignora chave desconhecida e chave fora do escopo", () => {
    expect(avisosDeBusca("?foo=bar&meta=0", "panorama")).toEqual([]);
    expect(avisosDeBusca("?ano=2020&ref=grupo", "panorama")).toEqual([]);
  });
  it("usa a primeira de chaves repetidas", () => {
    expect(parseBusca("?ano=2010&ano=2012")).toEqual({ ano: "2010" });
  });
  it("mantém o valor bruto em location.searchStr e entrega o padrão na busca validada", async () => {
    const router = criarRouter(createMemoryHistory({ initialEntries: ["/?ano=abc"] }));
    await router.load();
    expect(router.state.location.searchStr).toBe("?ano=abc");
    expect(ultimaBusca(router)).toEqual(expect.objectContaining({ ano: ANO_MAX }));
  });
});

describe("limites dos parâmetros de cenário", () => {
  it.each([
    ["meta", "40", 40],
    ["meta", "100", 100],
    ["cambio", "2", 2],
    ["cambio", "10", 10],
    ["ice", "5", 5],
    ["ice", "60", 60],
  ])("aceita %s=%s nos limites", (chave, bruto, esperado) => {
    expect(validarBusca("cenarios", { [chave]: bruto })).toMatchObject({ [chave]: esperado });
  });
  it.each([
    ["meta", "39.9"],
    ["meta", "100.1"],
    ["cambio", "1.99"],
    ["cambio", "10.01"],
    ["ice", "4.9"],
    ["ice", "60.1"],
  ])("rejeita %s=%s com aviso", (chave, bruto) => {
    expect(validarBusca("cenarios", { [chave]: bruto })).not.toHaveProperty(chave);
    expect(avisosDeBusca({ [chave]: bruto }, "cenarios").map((a) => a.parametro)).toEqual([chave]);
  });
});
