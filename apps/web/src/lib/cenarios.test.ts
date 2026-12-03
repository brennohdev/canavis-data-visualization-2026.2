import { describe, expect, it } from "vitest";
import type { CenarioMeta, CenarioPreco, SimulacaoResposta } from "./api";
import {
  focoDeMeta,
  referenciaDeMeta,
  rotuloCurtoDaMeta,
  textoDeDistancia,
  tituloDeCenarios,
  variacaoDoPreco,
} from "./cenarios";
import { evidenciasEmTexto, rotuloDaEvidencia, textoDaEvidencia } from "./leitura";
import { encaminhamentoDa } from "./prioridades";
const LEITURA = {
  regra_id: "R17",
  funcao: "destacar" as const,
  texto: "",
  severidade: "info" as const,
  evidencias: {},
  limitacoes: [],
};
function meta(id: CenarioMeta["id"], rotulo: string, valor: number): CenarioMeta {
  const distancia = 64.69 - valor;
  return {
    id,
    rotulo,
    meta_t_ha: valor,
    distancia_t_ha: distancia,
    distancia_pct: (100 * distancia) / valor,
    anos_atingidos: 1,
    anos_total: 11,
    leitura: LEITURA,
  };
}
function simulacao(metas: CenarioMeta[]): SimulacaoResposta {
  return {
    uf: "PB",
    territorio: "Paraíba",
    ano: 2023,
    produtividade_t_ha: 64.69,
    grupo: "médio porte",
    inicio_janela: 2013,
    fim_janela: 2023,
    ativo: false,
    metas,
    precos: [],
    serie: [],
    data_preco: null,
    leitura: [],
  };
}
describe("tituloDeCenarios", () => {
  it("usa a base quando não há meta informada", () => {
    const base = meta("base", "média ponderada das UFs de porte parecido", 62.56);
    expect(tituloDeCenarios(simulacao([base]))).toBe(
      "Paraíba em 2023: 2,1 t/ha acima da média ponderada das UFs de porte parecido (62,6 t/ha)",
    );
  });
  it("prefere a meta informada e troca o verbo conforme o sinal", () => {
    const base = meta("base", "média", 62.56);
    expect(tituloDeCenarios(simulacao([base, meta("ativo", "meta informada", 70)]))).toBe(
      "Paraíba em 2023: faltaram 5,3 t/ha para a meta de 70 t/ha",
    );
    expect(tituloDeCenarios(simulacao([base, meta("ativo", "meta informada", 60)]))).toBe(
      "Paraíba em 2023: 4,7 t/ha acima da meta de 60 t/ha",
    );
    expect(tituloDeCenarios(simulacao([meta("ativo", "meta informada", 64.69)]))).toBe(
      "Paraíba em 2023: produtividade igual à meta de 64,69 t/ha",
    );
  });
  it("não quebra sem metas", () => {
    expect(tituloDeCenarios(simulacao([]))).toBe("Paraíba em 2023: sem meta para comparar");
    expect(focoDeMeta(simulacao([]))).toBeUndefined();
  });
});
describe("auxiliares de cenário", () => {
  it("abrevia o rótulo da meta para o gráfico", () => {
    expect(rotuloCurtoDaMeta(meta("base", "média ponderada das UFs de porte parecido", 1))).toBe("Média de porte parecido");
    expect(rotuloCurtoDaMeta(meta("alt1", "média ponderada das UFs com dados", 1))).toBe("Média das UFs");
    expect(rotuloCurtoDaMeta(meta("alt2", "máximo da própria série, 2013–2023", 1))).toBe("Pico da série");
    expect(rotuloCurtoDaMeta(meta("ativo", "meta informada", 1))).toBe("Sua meta");
  });
  it("substitui participação por grupo e avisa", () => {
    expect(referenciaDeMeta("participacao")).toEqual({ ref: "grupo", ajustada: true });
    expect(referenciaDeMeta("selecao")).toEqual({ ref: "selecao", ajustada: false });
  });
  it("formata a distância com sinal", () => {
    expect(textoDeDistancia(meta("base", "x", 62.56))).toBe("+2,13 t/ha (+3,40 %)");
  });
  it("escolhe a variação do preço: frente à base ou em 90 dias", () => {
    const base = { variacao_base_pct: null, variacao_90_dias_pct: 9.81 } as CenarioPreco;
    const alternativo = { variacao_base_pct: -15, variacao_90_dias_pct: null } as CenarioPreco;
    const sem = { variacao_base_pct: null, variacao_90_dias_pct: null } as CenarioPreco;
    expect(variacaoDoPreco(base)?.contexto).toBe(" em cerca de 90 dias");
    expect(variacaoDoPreco(alternativo)).toMatchObject({ valor: -15, contexto: " frente à base" });
    expect(variacaoDoPreco(sem)).toBeUndefined();
  });
});
describe("evidências e encaminhamentos", () => {
  it("traduz chaves conhecidas e formata unidades", () => {
    expect(rotuloDaEvidencia("meta_t_ha")).toBe("Meta");
    expect(rotuloDaEvidencia("chave_nova")).toBe("chave nova");
    expect(textoDaEvidencia("ano", 2023)).toBe("2023");
    expect(textoDaEvidencia("reais_por_t", 2242.94)).toBe("2.242,94 R$/t");
    expect(textoDaEvidencia("pais", "Índia")).toBe("Índia");
    expect(evidenciasEmTexto({ meta_t_ha: 70, ano: 2023 })).toBe("Meta: 70 t/ha; Ano: 2023");
  });
  it("encaminha cada regra para uma tela e tem padrão", () => {
    expect(encaminhamentoDa("R11").destino).toBe("mercado");
    expect(encaminhamentoDa("R08").destino).toBe("cenarios");
    expect(encaminhamentoDa("R13").destino).toBe("uf");
    expect(encaminhamentoDa("R99").destino).toBe("uf");
  });
});
