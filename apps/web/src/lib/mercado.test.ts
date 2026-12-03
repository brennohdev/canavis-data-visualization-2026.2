import { describe, expect, it } from "vitest";
import type { FonteMercado, MercadoResposta } from "./api-mercado";
import {
  agregacaoDoPeriodo,
  barrasPorPais,
  cambioDoDia,
  desdeDoPeriodo,
  estadoDaFonte,
  formatarData,
  formatarVariacao,
  iceEmReais,
  posicaoLiquida,
  reaisPorTonelada,
  textoCenario,
  textoDefasagem,
  textoDeLeitura,
  tituloDoRecorte,
  variacaoDaSerie,
  variacaoPercentual,
} from "./mercado";
function fonte(extra: Partial<FonteMercado> = {}): FonteMercado {
  return {
    fonte_id: "x",
    nome: "Fonte X",
    status: "ok",
    origem: "snapshot",
    coletado_em: "2026-11-30T10:00:00Z",
    defasagem_dias: 2,
    licenca: "l",
    atribuicao: "a",
    url: "u",
    nao_oficial: false,
    erro: null,
    dado_ate: "2026-11-28",
    ...extra,
  };
}
describe("desdeDoPeriodo", () => {
  it.each([
    ["3m", "2026-12-01", "2026-09-01"],
    ["12m", "2026-12-01", "2025-12-01"],
    ["5a", "2026-12-01", "2021-12-01"],
    ["3m", "2026-05-31", "2026-02-28"],
    ["12m", "2024-02-29", "2023-02-28"],
    ["3m", "2026-02-15", "2025-11-15"],
  ] as const)("%s a partir de %s começa em %s", (periodo, hoje, esperado) => {
    const [ano, mes, dia] = hoje.split("-").map(Number);
    expect(desdeDoPeriodo(periodo, new Date(ano ?? 0, (mes ?? 1) - 1, dia))).toBe(esperado);
  });
  it("só os 5 anos pedem média mensal", () => {
    expect(agregacaoDoPeriodo("3m")).toBe("bruta");
    expect(agregacaoDoPeriodo("12m")).toBe("bruta");
    expect(agregacaoDoPeriodo("5a")).toBe("mensal");
  });
});
describe("conversão do ICE para reais", () => {
  it("usa 22,0462 US$/t por US¢/lb e a PTAX", () => {
    expect(reaisPorTonelada(20, 5.5)).toBeCloseTo(2425.082, 3);
    expect(reaisPorTonelada(10, 1)).toBeCloseTo(220.462, 3);
  });
  it("usa a PTAX do mesmo dia, ou a última anterior quando não há cotação no dia", () => {
    const ptax = [
      { data: "2026-11-27", valor: 5 },
      { data: "2026-11-30", valor: 6 },
    ];
    const ice = [
      { data: "2026-11-28", valor: 10 },
      { data: "2026-11-30", valor: 10 },
    ];
    const reais = iceEmReais(ice, ptax);
    expect(reais.map((p) => p.data)).toEqual(["2026-11-28", "2026-11-30"]);
    expect(reais[0]?.valor).toBeCloseTo(1102.31, 2);
    expect(reais[1]?.valor).toBeCloseTo(1322.772, 3);
    expect(cambioDoDia(ptax, "2026-11-29")).toBe(5);
  });
  it("não inventa valor antes da primeira PTAX", () => {
    expect(iceEmReais([{ data: "2026-01-01", valor: 10 }], [{ data: "2026-01-05", valor: 5 }])).toEqual([]);
    expect(cambioDoDia([{ data: "2026-01-05", valor: 5 }], "2026-01-01")).toBeUndefined();
  });
});
describe("cálculos de apoio", () => {
  it("posição líquida só existe nas datas com compra e venda", () => {
    expect(
      posicaoLiquida(
        [
          { data: "a", valor: 10 },
          { data: "b", valor: 20 },
        ],
        [{ data: "b", valor: 5 }],
      ),
    ).toEqual([{ data: "b", valor: 15 }]);
  });
  it("variação percentual não divide por zero", () => {
    expect(variacaoPercentual(100, 110)).toBeCloseTo(10);
    expect(variacaoPercentual(0, 5)).toBeUndefined();
    expect(formatarVariacao(22.22)).toBe("+22,2 %");
    expect(formatarVariacao(-3)).toBe("-3,0 %");
  });
  it("formata a data sem mudar de dia por fuso", () => {
    expect(formatarData("2026-11-30")).toBe("30/11/2026");
    expect(formatarData("2026-11-30T19:19:59Z")).toBe("30/11/2026");
  });
});
describe("estado e defasagem da fonte", () => {
  it("separa ao vivo, snapshot e fora do ar", () => {
    expect(estadoDaFonte(fonte({ origem: "ao_vivo" }))).toBe("ao_vivo");
    expect(estadoDaFonte(fonte())).toBe("snapshot");
    expect(estadoDaFonte(fonte({ status: "falha" }))).toBe("fora");
    expect(estadoDaFonte(fonte({ status: "ausente", origem: "ao_vivo" }))).toBe("fora");
  });
  it("diz data do dado e defasagem", () => {
    expect(textoDefasagem(fonte())).toBe("dado até 28/11/2026, 2 dias de atraso");
    expect(textoDefasagem(fonte({ defasagem_dias: 1 }))).toBe("dado até 28/11/2026, 1 dia de atraso");
    expect(textoDefasagem(fonte({ dado_ate: null, defasagem_dias: null }))).toBe(
      "sem data de dado, atraso não informado",
    );
  });
});
describe("barras por país", () => {
  const resposta: MercadoResposta = {
    fontes: [],
    observacoes: [],
    series: [
      ["br", 40000],
      ["in", 30000],
      ["th", 9000],
    ].flatMap(([pais, valor]) => [
      {
        serie_id: `psd_${pais}_producao`,
        fonte_id: "usda_psd",
        unidade: "mil t",
        agregacao: "bruta",
        pontos: [
          { data: "2025-01-01", valor: Number(valor) - 1 },
          { data: "2026-01-01", valor: Number(valor) },
        ],
      },
    ]),
  };
  it("usa o último ano de cada país, ordena do maior ao menor e destaca o Brasil", () => {
    const [producao] = barrasPorPais(resposta, ["th", "br", "in", "cn"], [
      { id: "producao", rotulo: "Produção" },
    ]);
    expect(producao?.ano).toBe(2026);
    expect(producao?.barras.map((b) => [b.rotulo, b.valor, b.destaque])).toEqual([
      ["Brasil", 40000, true],
      ["Índia", 30000, false],
      ["Tailândia", 9000, false],
    ]);
  });
  it("atributo sem dado devolve barras vazias", () => {
    const [exportacoes] = barrasPorPais(resposta, ["br"], [{ id: "exportacoes", rotulo: "Exportações" }]);
    expect(exportacoes?.barras).toEqual([]);
    expect(exportacoes?.ano).toBeUndefined();
  });
});
describe("texto de leitura", () => {
  const dados = {
    cambio: { data: "2026-11-30", valor: 5.5 },
    ice: { data: "2026-11-30", valor: 20 },
    reais: [
      { data: "2026-09-01", valor: 2000 },
      { data: "2026-11-30", valor: 2400 },
    ],
    fonteCambio: fonte({ nome: "BCB PTAX" }),
    fonteIce: fonte({ nome: "Yahoo (não oficial)" }),
  };
  it("traz datas, fontes e números, sem verbo causal", () => {
    const texto = textoDeLeitura(dados);
    expect(texto).toContain("30/11/2026");
    expect(texto).toContain("BCB PTAX");
    expect(texto).toContain("Yahoo (não oficial)");
    expect(texto).toContain("R$ 2.000/t em 01/09/2026 para R$ 2.400/t em 30/11/2026 (+20,0 %)");
    expect(texto).not.toMatch(/\b(porque|causa|causou|devido|provoc|impuls|por causa|levou)/i);
  });
  it("sem fonte não afirma nada sobre ela", () => {
    expect(textoDeLeitura({ reais: [] })).toBe("");
  });
  it("texto de cenário mostra a conta", () => {
    expect(textoCenario(20, 5.5)).toBe("20 US¢/lb com câmbio de R$ 5,50 dá R$ 2.425/t");
  });
});

describe("título e variação do recorte", () => {
  const sobe = [
    { data: "2026-01-01", valor: 100 },
    { data: "2026-02-01", valor: 110 },
  ];
  const cai = [
    { data: "2026-01-01", valor: 100 },
    { data: "2026-02-01", valor: 94.25 },
  ];
  it("calcula a variação entre o primeiro e o último ponto", () => {
    expect(variacaoDaSerie(sobe)).toBeCloseTo(10);
    expect(variacaoDaSerie(sobe.slice(0, 1))).toBeUndefined();
    expect(variacaoDaSerie([])).toBeUndefined();
  });
  it("afirma o achado com a direção e o período", () => {
    expect(tituloDoRecorte(sobe, "12m")).toBe("O açúcar em reais subiu 10,0 % nos últimos 12 meses");
    expect(tituloDoRecorte(cai, "3m")).toBe("O açúcar em reais caiu 5,8 % nos últimos 3 meses");
    expect(tituloDoRecorte(
        [
          { data: "2026-01-01", valor: 100 },
          { data: "2026-02-01", valor: 100.01 },
        ],
        "5a",
      )).toBe(
      "O açúcar em reais ficou estável nos últimos 5 anos",
    );
  });
  it("cai no título geral sem série", () => {
    expect(tituloDoRecorte([], "12m")).toBe("Mercado internacional do açúcar");
  });
});
describe("formatarInstante", () => {
  it("converte o instante em UTC para a data de Brasília", async () => {
    const { formatarInstante } = await import("./mercado");
    expect(formatarInstante("2026-12-02T02:41:33Z")).toBe("01/12/2026");
    expect(formatarInstante("2026-12-02T23:34:47Z")).toBe("02/12/2026");
    expect(formatarInstante("2026-12-02")).toBe("02/12/2026");
  });
});
