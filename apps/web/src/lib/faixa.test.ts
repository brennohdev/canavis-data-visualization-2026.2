import { describe, expect, it } from "vitest";
import { faixaDeOscilacao } from "@/lib/faixa";
describe("faixaDeOscilacao", () => {
  it("usa o tamanho médio da oscilação, sem sinal, como largura da faixa", () => {
    const faixa = faixaDeOscilacao(
      [
        { ano: 2003, valor: null },
        { ano: 2004, valor: 50 },
        { ano: 2005, valor: 52 },
      ],
      [
        { ano: 2003, valor: null },
        { ano: 2004, valor: 2 },
        { ano: 2005, valor: -4 },
      ],
    );
    expect(faixa?.amplitude).toBe(3);
    expect(faixa?.nivel.map((ponto) => ponto.valor)).toEqual([null, 50, 52]);
  });
  it("não devolve faixa sem dados dos dois lados", () => {
    expect(faixaDeOscilacao(undefined, [{ ano: 2004, valor: 1 }])).toBeUndefined();
    expect(faixaDeOscilacao([{ ano: 2004, valor: 50 }], [{ ano: 2004, valor: null }])).toBeUndefined();
    expect(faixaDeOscilacao([{ ano: 2004, valor: null }], [{ ano: 2004, valor: 1 }])).toBeUndefined();
  });
});
