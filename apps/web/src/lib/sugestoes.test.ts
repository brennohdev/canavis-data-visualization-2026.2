import { describe, expect, it } from "vitest";
import type { SugestaoFiltro } from "./api";
import { descreverSugestao, sugestaoAplicavel } from "./sugestoes";

function achado(extra: Partial<SugestaoFiltro> & Pick<SugestaoFiltro, "filtro">): SugestaoFiltro {
  return { resultados: 3, valor: null, ...extra };
}

describe("descreverSugestao", () => {
  it("área mínima e microrregião falam em municípios e limpam o filtro e a página", () => {
    const area = descreverSugestao(achado({ filtro: "area_min", resultados: 25 }), {
      tela: "municipios",
      areaMin: 999,
    });
    expect(area.texto).toBe("Sem a área mínima de 999 ha, há 25 municípios.");
    expect(area.alterar({ area_min: 999, pagina: 4 })).toEqual({ area_min: undefined, pagina: 1 });
    const micro = descreverSugestao(achado({ filtro: "micro", resultados: 1 }), { tela: "municipios" });
    expect(micro.texto).toBe("Sem o filtro de microrregião, há 1 município.");
    expect(micro.acao).toBe("Ver a Paraíba inteira");
  });

  it("porte e ano falam em UFs na comparação", () => {
    const porte = descreverSugestao(achado({ filtro: "tier", resultados: 14 }), { tela: "panorama" });
    expect(porte.texto).toBe("Sem o filtro de porte, há 14 UFs na comparação.");
    expect(porte.alterar({ tier: "pequena", ano: 2020 })).toEqual({ tier: undefined, ano: 2020 });
    const ano = descreverSugestao(achado({ filtro: "ano", valor: "2021", resultados: 1 }), {
      tela: "panorama",
    });
    expect(ano.texto).toBe("Em 2021, há 1 UF na comparação.");
    expect(ano.alterar({ ano: 2018, micro: "25021", pagina: 3 })).toEqual({ ano: 2021 });
  });

  it("nas prioridades fala em casos e sugere trocar a UF", () => {
    const uf = descreverSugestao(achado({ filtro: "uf", valor: "PB", resultados: 3 }), {
      tela: "prioridades",
    });
    expect(uf.texto).toBe("Para PB, há 3 casos para levar à reunião neste ano.");
    expect(uf.alterar({ uf: "PE", ano: 2023 })).toEqual({ uf: "PB", ano: 2023 });
  });
});

describe("sugestaoAplicavel", () => {
  it("devolve nada sem achado e aplica a alteração pedida ao clicar", () => {
    const recebidas: Partial<Record<string, unknown>>[] = [];
    const atualizar = (alterar: (atual: Record<string, never>) => Record<string, unknown>) => {
      recebidas.push(alterar({}));
    };
    expect(sugestaoAplicavel(null, { tela: "panorama" }, atualizar as never)).toBeUndefined();
    const sugestao = sugestaoAplicavel(
      achado({ filtro: "ano", valor: "2022" }),
      { tela: "prioridades" },
      atualizar as never,
    );
    sugestao?.aoAplicar();
    expect(recebidas).toEqual([{ ano: 2022 }]);
  });
});
