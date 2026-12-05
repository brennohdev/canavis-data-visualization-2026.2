import { describe, expect, it } from "vitest";
import { espalharRotulos, linhasDoGrupo, linhasDePosicao } from "@/lib/slope";

const par = (id: string, inicio: number | null, fim: number | null) => ({
  id,
  rotulo: id.toUpperCase(),
  nome: id,
  inicio,
  fim,
});

describe("linhasDePosicao", () => {
  it("calcula a posição em cada ano e diz quem ganhou, perdeu ou manteve", () => {
    const linhas = linhasDePosicao([par("a", 50, 70), par("b", 60, 55), par("c", 40, 40)]);
    expect(linhas.map((linha) => [linha.posicaoInicio, linha.posicaoFim, linha.movimento])).toEqual([
      [2, 1, "ganhou"],
      [1, 2, "perdeu"],
      [3, 3, "manteve"],
    ]);
  });
  it("quem não tem valor em um dos anos fica sem comparação e não entra na posição do outro", () => {
    const linhas = linhasDePosicao([par("a", 50, 70), par("b", null, 55), par("c", 60, null)]);
    expect(linhas[1]).toMatchObject({ posicaoInicio: null, posicaoFim: 2, movimento: null });
    expect(linhas[2]).toMatchObject({ posicaoInicio: 1, posicaoFim: null, movimento: null });
    expect(linhas[0]).toMatchObject({ posicaoInicio: 2, posicaoFim: 1, movimento: "ganhou" });
  });
});

describe("espalharRotulos", () => {
  it("mantém a distância mínima entre rótulos e preserva a ordem original", () => {
    const entrada = [10, 10.1, 10.2, 5];
    const saida = espalharRotulos(entrada, 1);
    const ordenada = saida.map((valor, indice) => ({ valor, indice })).sort((a, b) => b.valor - a.valor);
    for (let i = 1; i < ordenada.length; i += 1) {
      expect((ordenada[i - 1]?.valor ?? 0) - (ordenada[i]?.valor ?? 0)).toBeGreaterThanOrEqual(1 - 1e-9);
    }
    expect(ordenada.map((item) => item.indice)).toEqual([2, 1, 0, 3]);
  });
  it("não mexe em rótulos já separados e aceita lista vazia", () => {
    expect(espalharRotulos([30, 20, 10], 1)).toEqual([30, 20, 10]);
    expect(espalharRotulos([], 1)).toEqual([]);
  });
});

describe("linhasDoGrupo", () => {
  const pares = [
    { id: "uf:25", sigla: "PB", nome: "Paraíba", tier: "media escala" },
    { id: "uf:15", sigla: "PA", nome: "Pará", tier: "media escala" },
    { id: "uf:35", sigla: "SP", nome: "São Paulo", tier: "grande escala industrial" },
  ];
  it("fica só com o grupo, ordena pelo valor final e deixa sem valor por último", () => {
    const linhas = linhasDoGrupo(
      pares,
      "media escala",
      [{ territorio_id: "uf:25", valor: 50 }, { territorio_id: "uf:15", valor: 60 }],
      [{ territorio_id: "uf:25", valor: 64 }, { territorio_id: "uf:15", valor: null }],
    );
    expect(linhas.map((linha) => linha.id)).toEqual(["uf:25", "uf:15"]);
    expect(linhas[1]?.movimento).toBeNull();
  });
  it("sem grupo não há pares", () => {
    expect(linhasDoGrupo(pares, null, [], [])).toEqual([]);
  });
});
