import { describe, expect, it } from "vitest";
import { CORTES_PRODUTIVIDADE, areasDoMapa, classeDaRampa, rotulosDaRampa, textoDaProdutividade } from "@/lib/mapa";

describe("classeDaRampa", () => {
  it.each([
    [10, 1],
    [39.99, 1],
    [40, 2],
    [64.7, 4],
    [79.9, 5],
    [80, 6],
    [200, 6],
  ])("%s t/ha cai na classe %s", (valor, classe) => {
    expect(classeDaRampa(valor, CORTES_PRODUTIVIDADE)).toBe(classe);
  });
});

describe("rotulosDaRampa", () => {
  it("descreve as seis faixas em palavras", () => {
    expect(rotulosDaRampa(CORTES_PRODUTIVIDADE)).toEqual([
      "menos de 40",
      "40 a 50",
      "50 a 60",
      "60 a 70",
      "70 a 80",
      "80 ou mais",
    ]);
  });
  it("sem cortes não há faixas", () => {
    expect(rotulosDaRampa([])).toEqual([]);
  });
});

describe("textoDaProdutividade", () => {
  it("separa valor, sem produção e sem informação, sem usar zero", () => {
    expect(textoDaProdutividade(64.69, "presente")).toBe("64,69 t/ha");
    expect(textoDaProdutividade(null, "sem_producao")).toBe("sem produção de cana");
    expect(textoDaProdutividade(null, "suprimido")).toBe("sem informação");
  });
});

describe("areasDoMapa", () => {
  const malha = [
    { territorio_id: "uf:25", geometria: { type: "Polygon" } },
    { territorio_id: "uf:12", geometria: { type: "Polygon" } },
    { territorio_id: "uf:99", geometria: { type: "Polygon" } },
  ];
  const itens = [
    { territorio_id: "uf:25", nome: "Paraíba", valor: 64.69, situacao: "presente" },
    { territorio_id: "uf:12", nome: "Acre - AC", valor: null, situacao: "suprimido" },
  ];
  it("junta malha e valores, destaca um território e descarta área sem item", () => {
    const areas = areasDoMapa(malha, itens, {
      destaque: "uf:25",
      nomeCurto: (nome) => nome.replace(/ - [A-Z]{2}$/, ""),
      rotuloNoMapa: (id) => (id === "uf:25" ? "PB" : undefined),
    });
    expect(areas.map((area) => area.id)).toEqual(["uf:25", "uf:12"]);
    expect(areas[0]).toMatchObject({ rotulo: "Paraíba", rotuloNoMapa: "PB", destaque: true, valor: 64.69 });
    expect(areas[1]).toMatchObject({ rotulo: "Acre", valor: null, texto: "sem informação", destaque: false });
  });
});
