import { describe, expect, it } from "vitest";
import { ROTULO_DO_TIER, TIERS } from "./busca";
import { nomeDaRegra, nomeDoTipo } from "./leitura";
import { rotuloDoGrupo, textoDoFiltro } from "./rotulos";

describe("rótulos de porte", () => {
  it("troca o valor interno do grupo pelo nome de exibição, em um só lugar", () => {
    expect(rotuloDoGrupo(TIERS.media)).toBe(ROTULO_DO_TIER.media);
    expect(rotuloDoGrupo("grande escala industrial")).toBe("grande porte");
    expect(rotuloDoGrupo("pequena/marginal")).toBe("pequeno porte");
    expect(rotuloDoGrupo(null)).toBe("sem grupo");
    expect(textoDoFiltro("tier", "media")).toBe("médio porte");
  });
});

describe("nomes de regra e de tipo", () => {
  it("mostra um nome humano, nunca o código da regra", () => {
    expect(nomeDaRegra("R12")).toBe("Dados insuficientes");
    expect(nomeDaRegra("R99")).toBe("Leitura dos dados");
    expect(nomeDoTipo("sugerir")).toBe("sugestão");
    expect(nomeDoTipo("outro")).toBe("leitura");
  });
});
