import { describe, expect, it } from "vitest";
import {
  compararProdutividade,
  diferencaParaAnoAnterior,
  estadoDaSituacao,
  mediaPorFase,
  nomeCurto,
  posicaoNoGrupo,
  tituloDoAchado,
} from "@/lib/pam";
describe("compararProdutividade", () => {
  const referenciaBrasil = 77.900903882;

  it.each([
    ["Distrito Federal", 85, 7.099096118, "acima"],
    ["São Paulo", 80.0661395516, 2.1652356696, "acima"],
    ["Paraíba", 64.6923844485, -13.2085194335, "abaixo"],
  ] as const)("calcula %s em t/ha contra a mesma referência", (_, produtividade, diferenca, sentido) => {
    const resultado = compararProdutividade(produtividade, referenciaBrasil);
    expect(resultado.diferenca).toBeCloseTo(diferenca, 10);
    expect(resultado.sentido).toBe(sentido);
  });

  it("marca igualdade sem depender de cor", () => {
    expect(compararProdutividade(referenciaBrasil, referenciaBrasil)).toEqual({
      diferenca: 0,
      sentido: "igual",
    });
  });
});
describe("tituloDoAchado", () => {
  it("afirma o achado conforme a referência escolhida", () => {
    expect(tituloDoAchado("Paraíba", 2023, "grupo", 3.4071)).toBe(
      "Paraíba em 2023: produtividade 3,4% acima da média das UFs de porte parecido",
    );
    expect(tituloDoAchado("Paraíba", 2023, "selecao", -16.9555)).toBe(
      "Paraíba em 2023: produtividade 17,0% abaixo da média das UFs com dados",
    );
    expect(tituloDoAchado("Paraíba", 2023, "participacao", 0.9036)).toBe(
      "Paraíba em 2023: 0,9% da produção das UFs com dados",
    );
  });
  it("não inventa valor quando falta dado", () => {
    expect(tituloDoAchado("Acre", 2023, "grupo", null)).toBe(
      "Acre em 2023: sem dado para esta comparação",
    );
  });
});
describe("mediaPorFase", () => {
  it("ignora anos sem informação e não os trata como zero", () => {
    const pontos = [
      { ano: 2003, valor: 10 },
      { ano: 2004, valor: null },
      { ano: 2005, valor: 20 },
      { ano: 2013, valor: 30 },
    ];
    const [fase1, fase2] = mediaPorFase(pontos);
    expect(fase1?.media).toBe(15);
    expect(fase1?.n).toBe(2);
    expect(fase2?.media).toBe(30);
  });
  it("devolve média nula quando a fase não tem nenhum ano", () => {
    expect(mediaPorFase([{ ano: 2003, valor: null }])[0]?.media).toBeNull();
  });
});
describe("posicaoNoGrupo", () => {
  const pares = [
    { id: "uf:1", sigla: "A", nome: "A", tier: "media" },
    { id: "uf:2", sigla: "B", nome: "B", tier: "media" },
    { id: "uf:3", sigla: "C", nome: "C", tier: "grande" },
    { id: "uf:4", sigla: "D", nome: "D", tier: "media" },
  ];
  const ranking = [
    { territorio_id: "uf:3", valor: 90 },
    { territorio_id: "uf:2", valor: 70 },
    { territorio_id: "uf:1", valor: 60 },
    { territorio_id: "uf:4", valor: null },
  ];
  it("conta só o grupo do território e só quem tem valor", () => {
    expect(posicaoNoGrupo("uf:1", "media", ranking, pares)).toEqual({ posicao: 2, total: 2 });
  });
  it("não devolve posição sem grupo", () => {
    expect(posicaoNoGrupo("uf:1", null, ranking, pares)).toBeUndefined();
  });
});
describe("estadoDaSituacao", () => {
  it("separa zero registrado de dado suprimido", () => {
    expect(estadoDaSituacao("sem_producao", null)).toEqual({
      ausente: false,
      valor: 0,
      texto: "0 · sem produção",
    });
    expect(estadoDaSituacao("suprimido", null)).toEqual({
      ausente: true,
      valor: null,
      texto: "sem informação",
    });
    expect(estadoDaSituacao("presente", 12)).toEqual({ ausente: false, valor: 12 });
  });
});
describe("diferencaParaAnoAnterior e nomeCurto", () => {
  it("calcula a diferença só quando os dois anos têm valor", () => {
    const pontos = [
      { ano: 2022, valor: 56 },
      { ano: 2023, valor: 64 },
    ];
    expect(diferencaParaAnoAnterior(pontos, 2023)).toEqual({ diferenca: 8, anterior: 2022 });
    expect(diferencaParaAnoAnterior([{ ano: 2022, valor: null }, ...pontos.slice(1)], 2023)).toBeUndefined();
  });
  it("tira o sufixo da UF do nome", () => {
    expect(nomeCurto("Sapé - PB")).toBe("Sapé");
  });
});
