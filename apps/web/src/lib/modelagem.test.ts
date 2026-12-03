import { describe, expect, it } from "vitest";
import type { TendenciaTerritorio } from "@/lib/api";
import { sensibilidadeMix } from "@/test/api-falsa";
import { achadosProibidos } from "@/test/termos-proibidos";
import { descricaoDosPontos, leituraDe, textoDaSensibilidade } from "@/lib/sensibilidade";
import { classeDaTendencia, lerTendencia, resumirTendencias } from "@/lib/tendencias";
function item(extra: Partial<TendenciaTerritorio> = {}): TendenciaTerritorio {
  return {
    territorio_id: "microrregiao:25021",
    nome: "Sapé - PB",
    status: "ok",
    classe: "sobe",
    classe_sem_ultimo_ano: "sobe",
    inclinacao_t_ha_ano: 0.8,
    ic95_inferior: 0.2,
    ic95_superior: 1.4,
    inclinacao_robusta_t_ha_ano: 0.7,
    robusta_concorda: true,
    n: 10,
    ano_inicial: 2014,
    ano_final: 2023,
    ...extra,
  };
}
describe("leitura da tendência em palavras simples", () => {
  it("sobe com a margem de incerteza dita por extenso", () => {
    const leitura = lerTendencia(item(), 10);
    expect(leitura.classe).toBe("sobe");
    expect(leitura.frase).toBe(
      "Sobe cerca de 0,8 t/ha por ano. A margem de incerteza vai de 0,2 a 1,4 t/ha.",
    );
    expect(leitura.avisos).toEqual([]);
  });
  it("cai mostra o valor sem o sinal e a margem com sinal", () => {
    const leitura = lerTendencia(
      item({ classe: "cai", inclinacao_t_ha_ano: -1.2, ic95_inferior: -2.1, ic95_superior: -0.3 }),
      5,
    );
    expect(leitura.frase).toBe(
      "Cai cerca de 1,2 t/ha por ano. A margem de incerteza vai de -2,1 a -0,3 t/ha.",
    );
  });
  it("estável diz que não dá para afirmar", () => {
    const leitura = lerTendencia(
      item({ classe: "estavel", inclinacao_t_ha_ano: 0.2, ic95_inferior: -0.4, ic95_superior: 0.9 }),
      10,
    );
    expect(leitura.frase).toContain("não dá para afirmar se sobe ou cai");
    expect(leitura.frase).toContain("inclui zero");
  });
  it("sem estimativa explica o motivo e não inventa número", () => {
    const leitura = lerTendencia(
      item({ classe: "indisponivel", status: "serie_incompleta", inclinacao_t_ha_ano: null, ic95_inferior: null, ic95_superior: null }),
      10,
    );
    expect(leitura.classe).toBe("indefinida");
    expect(leitura.frase).toMatch(/faltam anos com produção/);
    expect(leitura.resumo).toBe("sem estimativa");
  });
  it("avisa quando a conferência diverge ou o último ano muda a classe", () => {
    const leitura = lerTendencia(item({ robusta_concorda: false, classe_sem_ultimo_ano: "estavel" }), 10);
    expect(leitura.avisos).toEqual([
      "Um ou dois anos fora do padrão podem estar puxando este resultado.",
      "Sem o último ano (2023), o resultado passa a ser «estável».",
    ]);
  });
  it("resume as contagens com concordância", () => {
    const itens = [
      item(),
      item({ classe: "estavel" }),
      item({ classe: "estavel" }),
      item({ classe: "indisponivel" }),
    ];
    expect(resumirTendencias(itens, 10)).toBe(
      "Nos últimos 10 anos, 1 sobe, 2 ficam estáveis e nenhuma cai (3 microrregiões com estimativa). 1 microrregião fica sem estimativa por faltar ano com produção.",
    );
    expect(resumirTendencias([item({ classe: "indisponivel" })], 5)).toMatch(/Nenhuma microrregião/);
    expect(classeDaTendencia("qualquer")).toBe("indefinida");
  });
  it("nada do que a tela escreve usa jargão proibido", () => {
    const textos = [
      lerTendencia(item(), 10),
      lerTendencia(item({ classe: "estavel", robusta_concorda: null }), 10),
      lerTendencia(item({ robusta_concorda: false, classe_sem_ultimo_ano: "cai" }), 10),
    ].flatMap((leitura) => [leitura.frase, leitura.resumo, ...leitura.avisos]);
    expect(achadosProibidos(textos)).toEqual([]);
  });
});
describe("leitura da sensibilidade em palavras simples", () => {
  it("resultado nulo é dito como nulo, com margem que inclui zero", () => {
    const texto = textoDaSensibilidade(sensibilidadeMix(), "Paraíba");
    expect(texto?.diz[0]).toBe(
      "Não encontramos relação clara entre o preço do açúcar em reais e a fatia de açúcar da Paraíba (21 safras, de 2005/06 a 2025/26).",
    );
    expect(texto?.diz[1]).toContain("cada R$ 1.000 a mais por tonelada");
    expect(texto?.diz[1]).toContain("Essa margem inclui zero e até o sentido contrário.");
    expect(texto?.diz.join(" ")).toContain("Por isso não o tratamos como achado.");
    expect(texto?.naoDiz.join(" ")).toContain("Ausência de sinal não é prova de ausência de efeito.");
    expect(texto?.naoDiz.join(" ")).toContain("Não é previsão.");
  });
  it("resultado positivo não vira causa", () => {
    const texto = textoDaSensibilidade(sensibilidadeMix("positiva"), "Paraíba");
    expect(texto?.diz[0]).toContain("tendeu a ser maior");
    expect(texto?.naoDiz[0]).toContain("Não diz que o preço causa a mudança no mix");
  });
  it("sem dados ou com mercado fora do ar não gera texto", () => {
    expect(textoDaSensibilidade(sensibilidadeMix("sem_relacao_clara", "mercado_indisponivel"), "Paraíba")).toBeUndefined();
  });
  it("acha a leitura pela base e pela janela de preço", () => {
    const dados = sensibilidadeMix();
    expect(leituraDe(dados, "variacoes")?.n).toBe(20);
    expect(leituraDe(dados, "variacoes", "durante")?.leitura).toBe("sinal_isolado");
    expect(descricaoDosPontos(dados)).toContain("sem relação clara");
  });
  it("os textos passam na lista de termos proibidos", () => {
    for (const leitura of ["sem_relacao_clara", "positiva", "negativa"]) {
      const texto = textoDaSensibilidade(sensibilidadeMix(leitura), "Paraíba");
      expect(achadosProibidos([...(texto?.diz ?? []), ...(texto?.naoDiz ?? [])])).toEqual([]);
    }
  });
});
