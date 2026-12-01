import { describe, expect, it } from "vitest";
import type { components } from "./api-tipos";
import type { ProducaoUF } from "./api";
import { validarBusca } from "./busca";
import { formatarInteiro, formatarToneladasPorHa } from "./formato";
import { textoProducao } from "./texto";

const pb2021: components["schemas"]["ProducaoUFResposta"] = {
  sigla: "PB",
  territorio_id: "uf:25",
  nome: "Paraíba",
  ano: 2021,
  produtividade_t_ha: 55.653875,
  quantidade_produzida_t: 5630113,
  area_colhida_ha: 101163,
};

const doEsquema: ProducaoUF = pb2021;

describe("formato pt-BR", () => {
  it("usa vírgula decimal e ponto de milhar", () => {
    expect(formatarToneladasPorHa(55.653875)).toBe("55,7 t/ha");
    expect(formatarInteiro(5630113)).toBe("5.630.113");
  });

  it("nunca transforma ausente em zero", () => {
    expect(formatarInteiro(null)).toBe("dado ausente");
    expect(formatarToneladasPorHa(null)).toBe("dado ausente");
  });
});

describe("tipos da API", () => {
  it("ProducaoUF vem do esquema gerado", () => {
    expect(doEsquema.territorio_id).toBe("uf:25");
  });
});

describe("textoProducao", () => {
  it("descreve a produção sem verbos de causa", () => {
    expect(textoProducao(pb2021)).toBe(
      "Em 2021, Paraíba produziu 5,6 milhões de toneladas de cana, com produtividade de 55,7 t/ha.",
    );
  });

  it("avisa quando o valor está ausente", () => {
    const texto = textoProducao({ ...pb2021, produtividade_t_ha: null });
    expect(texto).toContain("não há dado");
  });
});

describe("validarBusca (ano na URL)", () => {
  it("aceita ano válido", () => {
    expect(validarBusca("microrregiao", { ano: "2015" }).ano).toBe(2015);
    expect(validarBusca("microrregiao", { ano: 2003 }).ano).toBe(2003);
  });
  it("cai no padrão 2023 quando ausente ou inválido", () => {
    expect(validarBusca("microrregiao", {}).ano).toBe(2023);
    expect(validarBusca("microrregiao", { ano: "abc" }).ano).toBe(2023);
    expect(validarBusca("microrregiao", { ano: 1999 }).ano).toBe(2023);
    expect(validarBusca("microrregiao", { ano: 2024 }).ano).toBe(2023);
  });
});
