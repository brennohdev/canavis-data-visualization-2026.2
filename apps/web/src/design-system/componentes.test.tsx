import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRouter,
} from "@tanstack/react-router";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, describe, expect, expectTypeOf, it, vi } from "vitest";
import { AvisoAjuste } from "@/components/dados/aviso-ajuste";
import { ChipFiltro } from "@/components/dados/chip-filtro";
import { EstadoDaVisao } from "@/components/dados/estado-da-visao";
import { SeloCenario } from "@/components/dados/selo-cenario";
import { TabelaMunicipios } from "@/components/dados/tabela-municipios";
import { Carregando, ErroCarga } from "@/components/dados/estado-consulta";
import { Kpi } from "@/components/dados/kpi";
import { ItemLegenda, Legenda } from "@/components/dados/legenda";
import { CartaoCenario } from "@/components/dados/cartao-cenario";
import { CartaoPrioridade } from "@/components/dados/cartao-prioridade";
import { PainelLeitura } from "@/components/dados/painel-leitura";
import {
  SeloFonte,
  ListaFontes,
  RodapeFonte,
} from "@/components/dados/selo-fonte";
import { Logo, SimboloCanaVis } from "@/components/marca/logo";
import { CabecalhoPagina } from "@/components/ui/cabecalho-pagina";
import { Casca } from "@/components/ui/casca";
import { ControleSegmentado } from "@/components/ui/controle-segmentado";
import { Faixa } from "@/components/ui/faixa";
import { Grade } from "@/components/ui/grade";
import { PainelInsights } from "@/components/dados/painel-insights";
import { TabelaPares } from "@/components/dados/tabela-pares";
import { Fila, ListaFila } from "@/components/ui/fila";
import { Secao } from "@/components/ui/secao";
import { GraficoInclinacao } from "@/components/ui/grafico-inclinacao";
import { GraficoRanking } from "@/components/ui/grafico-ranking";
import { GraficoSerieAnual } from "@/components/ui/grafico-serie-anual";
import { Grafico } from "@/components/ui/grafico";
import { GraficoBarras } from "@/components/ui/grafico-barras";
import { GraficoSerie } from "@/components/ui/grafico-serie";
import { TabelaEquivalente } from "@/components/ui/tabela-equivalente";
import type { FonteMercado } from "@/lib/api-mercado";
import { Botao } from "@/components/ui/botao";
import { CampoNumero } from "@/components/ui/campo-numero";
import { Seletor } from "@/components/ui/seletor";
import { Card } from "@/components/ui/card";
import { LinkTexto } from "@/components/ui/link-texto";
import { Pagina } from "@/components/ui/pagina";
import { Texto } from "@/components/ui/texto";
import { Titulo } from "@/components/ui/titulo";

afterEach(cleanup);

describe("Titulo", () => {
  it("nível 1 é h1 no tamanho de título da marca", () => {
    render(<Titulo nivel={1}>Título</Titulo>);
    const titulo = screen.getByRole("heading", { level: 1 });
    expect(titulo).toHaveClass("text-titulo", "font-bold", "text-balance");
  });

  it("nível 2 é h2 secundário", () => {
    render(<Titulo nivel={2}>Subtítulo</Titulo>);
    const titulo = screen.getByRole("heading", { level: 2 });
    expect(titulo).toHaveClass(
      "text-sm",
      "text-texto-secundario",
      "font-semibold",
    );
  });
});

describe("Texto", () => {
  it.each([
    ["padrao", "base", []],
    ["secundario", "pequeno", ["text-texto-secundario", "text-sm"]],
    ["erro", "base", ["text-abaixo-texto"]],
  ] as const)("tom %s e tamanho %s", (tom, tamanho, classes) => {
    render(
      <Texto tom={tom} tamanho={tamanho}>
        conteúdo
      </Texto>,
    );
    const texto = screen.getByText("conteúdo");
    for (const classe of classes) expect(texto).toHaveClass(classe);
  });
});

describe("LinkTexto", () => {
  function renderizar(tamanho: "base" | "pequeno") {
    const raiz = createRootRoute({
      component: () => (
        <LinkTexto to="/" tamanho={tamanho}>
          voltar
        </LinkTexto>
      ),
    });
    const router = createRouter({
      routeTree: raiz,
      history: createMemoryHistory({ initialEntries: ["/"] }),
    });
    render(<RouterProvider router={router} />);
  }

  it("tamanho base usa a cor da marca com sublinhado", async () => {
    renderizar("base");
    const link = await screen.findByRole("link", { name: "voltar" });
    expect(link).toHaveClass("text-marca", "underline");
    expect(link).not.toHaveClass("text-sm");
  });

  it("tamanho pequeno acrescenta text-sm", async () => {
    renderizar("pequeno");
    expect(await screen.findByRole("link", { name: "voltar" })).toHaveClass(
      "text-sm",
    );
  });
});

describe("ItemLegenda e Legenda", () => {
  it.each([
    ["etanol", "hachura-etanol"],
    ["ausente", "hachura-ausente"],
    ["marca", "bg-marca"],
  ] as const)("padrão %s usa %s e esconde a amostra", (padrao, classe) => {
    const { container } = render(
      <ul>
        <ItemLegenda padrao={padrao}>Rótulo</ItemLegenda>
      </ul>,
    );
    const amostra = container.querySelector("span");
    expect(amostra).toHaveClass(classe);
    expect(amostra).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByText("Rótulo")).toBeInTheDocument();
  });

  it("Legenda mostra o título e a lista", () => {
    render(
      <Legenda titulo="Legenda de teste">
        <ItemLegenda padrao="marca">Paraíba</ItemLegenda>
      </Legenda>,
    );
    expect(
      screen.getByRole("heading", { level: 2, name: "Legenda de teste" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("list")).toBeInTheDocument();
  });
});

describe("Kpi", () => {
  it("marca o valor com data-kpi e o detalhe com .num", () => {
    const { container } = render(
      <Kpi
        rotulo="Produtividade"
        valor="55,7 t/ha"
        detalhe={{ rotulo: "Quantidade produzida", valor: "5.630.113 t" }}
      />,
    );
    expect(container.querySelector("[data-kpi]")).toHaveTextContent(
      "55,7 t/ha",
    );
    expect(container.querySelector(".num")).toHaveTextContent("5.630.113 t");
    expect(screen.getByText("Produtividade")).toHaveClass(
      "text-texto-secundario",
    );
  });

  it("dispensa o detalhe", () => {
    const { container } = render(<Kpi rotulo="Área" valor="1" />);
    expect(container.querySelector(".num")).toBeNull();
  });
});

describe("PainelLeitura, Card e Pagina", () => {
  it("PainelLeitura usa a classe leitura", () => {
    render(<PainelLeitura>texto</PainelLeitura>);
    expect(screen.getByText("texto")).toHaveClass("leitura");
  });

  it("Card usa superfície, raio e sombra dos tokens", () => {
    render(<Card data-testid="card">x</Card>);
    expect(screen.getByTestId("card")).toHaveClass(
      "bg-superficie",
      "rounded-painel",
      "border-borda-suave",
      "shadow-painel",
    );
  });

  it("Pagina é o landmark main", () => {
    render(<Pagina>x</Pagina>);
    expect(screen.getByRole("main")).toHaveClass("max-w-conteudo");
    expect(screen.getByRole("main")).toHaveAttribute("id", "conteudo");
  });

  it("Card não aceita className nem style", () => {
    expectTypeOf<ComponentProps<typeof Card>>().not.toHaveProperty("className");
    expectTypeOf<ComponentProps<typeof Card>>().not.toHaveProperty("style");
  });
});

describe("estados de consulta", () => {
  it("Carregando anuncia status ocupado", () => {
    render(<Carregando />);
    const estado = screen.getByRole("status");
    expect(estado).toHaveAttribute("aria-busy", "true");
    expect(estado).toHaveTextContent("Carregando dados…");
  });

  it("ErroCarga usa a mensagem recebida em tom de erro", () => {
    render(<ErroCarga mensagem="Dados indisponíveis." />);
    const alerta = screen.getByRole("alert");
    expect(alerta).toHaveTextContent("Dados indisponíveis.");
    expect(alerta).toHaveClass("text-abaixo-texto");
  });

  it("ErroCarga cai na microcopy padrão sem mensagem", () => {
    render(<ErroCarga />);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Não foi possível carregar estes dados.",
    );
  });
});

describe("Botao", () => {
  it.each([
    ["primario", ["bg-marca", "text-superficie"]],
    ["secundario", ["border-eixo", "bg-superficie"]],
    ["discreto", ["text-marca", "underline"]],
  ] as const)("variante %s", (variante, classes) => {
    render(<Botao variante={variante}>Ação</Botao>);
    const botao = screen.getByRole("button", { name: "Ação" });
    for (const classe of classes) expect(botao).toHaveClass(classe);
    expect(botao).toHaveAttribute("type", "button");
  });
  it("não aceita className nem style", () => {
    expectTypeOf<ComponentProps<typeof Botao>>().not.toHaveProperty(
      "className",
    );
    expectTypeOf<ComponentProps<typeof Botao>>().not.toHaveProperty("style");
  });
});
describe("Seletor", () => {
  it("associa o rótulo ao select e devolve o valor escolhido", () => {
    const aoMudar = vi.fn();
    render(
      <Seletor
        rotulo="Ano"
        valor="2023"
        opcoes={[
          { valor: "2023", rotulo: "2023" },
          { valor: "2022", rotulo: "2022" },
        ]}
        onChange={aoMudar}
      />,
    );
    const select = screen.getByLabelText("Ano");
    expect(select).toHaveValue("2023");
    fireEvent.change(select, { target: { value: "2022" } });
    expect(aoMudar).toHaveBeenCalledWith("2022");
  });
});
describe("CampoNumero", () => {
  it("associa o rótulo ao campo e respeita min e max", () => {
    const aoMudar = vi.fn();
    render(
      <CampoNumero
        rotulo="Meta"
        valor={undefined}
        min={1}
        max={200}
        onChange={aoMudar}
      />,
    );
    const campo = screen.getByLabelText("Meta");
    expect(campo).toHaveAttribute("type", "number");
    expect(campo).toHaveAttribute("min", "1");
    expect(campo).toHaveAttribute("max", "200");
    fireEvent.change(campo, { target: { value: "65" } });
    expect(aoMudar).toHaveBeenLastCalledWith(65);
    fireEvent.change(campo, { target: { value: "500" } });
    expect(aoMudar).toHaveBeenCalledTimes(1);
    fireEvent.change(campo, { target: { value: "" } });
    expect(aoMudar).toHaveBeenLastCalledWith(undefined);
  });
});
describe("ChipFiltro", () => {
  it("mostra nome e valor e remove pelo botão rotulado", () => {
    const remover = vi.fn();
    render(
      <ul>
        <ChipFiltro nome="Ano" valor="2021" onRemover={remover} />
      </ul>,
    );
    expect(screen.getByText("Ano: 2021")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Remover filtro Ano" }));
    expect(remover).toHaveBeenCalledTimes(1);
  });
});
describe("AvisoAjuste", () => {
  it("anuncia cada parâmetro ajustado em role status", () => {
    render(
      <AvisoAjuste
        avisos={[
          { parametro: "ano", rotulo: "ano", padrao: "2023" },
          { parametro: "meta", rotulo: "meta", padrao: "sem filtro" },
        ]}
      />,
    );
    const aviso = screen.getByRole("status");
    expect(aviso).toHaveTextContent(
      "Ajustamos o parâmetro ano para o padrão (2023).",
    );
    expect(aviso).toHaveTextContent(
      "Ajustamos o parâmetro meta para o padrão (sem filtro).",
    );
  });
  it("não renderiza nada sem avisos", () => {
    render(<AvisoAjuste avisos={[]} />);
    expect(screen.queryByRole("status")).toBeNull();
  });
});
describe("SeloCenario", () => {
  it("mostra o cenário ativo e volta ao realizado", () => {
    const voltar = vi.fn();
    const { container } = render(<SeloCenario meta={65} onVoltar={voltar} />);
    expect(screen.getByText("Cenário: meta 65 t/ha")).toBeInTheDocument();
    expect(container.querySelector("[data-cenario='ativo']")).not.toBeNull();
    fireEvent.click(
      screen.getByRole("button", { name: "voltar ao realizado" }),
    );
    expect(voltar).toHaveBeenCalledTimes(1);
  });
});
describe("EstadoDaVisao", () => {
  it("lista os parâmetros da rota em português", () => {
    render(
      <EstadoDaVisao
        rota="uf"
        busca={{ ano: 2021, ref: "selecao", janela: 10, meta: 65 }}
      />,
    );
    expect(screen.getByText("Estado da visão")).toBeInTheDocument();
    expect(screen.getByText("Referência").nextElementSibling).toHaveTextContent(
      "Seleção",
    );
    expect(screen.getByText("Ano").nextElementSibling).toHaveTextContent(
      "2021",
    );
    expect(screen.getByText("Meta").nextElementSibling).toHaveTextContent(
      "65 t/ha",
    );
    expect(screen.getByText("Tier").nextElementSibling).toHaveTextContent(
      "sem filtro",
    );
  });
  it("informa quando a rota não tem filtros", () => {
    render(<EstadoDaVisao rota="metodologia" busca={{}} />);
    expect(screen.getByText("Sem filtros nesta tela.")).toBeInTheDocument();
  });
});
describe("TabelaMunicipios", () => {
  it("tem legenda, cabeçalhos e formata ausente sem virar zero", () => {
    render(
      <TabelaMunicipios
        legenda="Municípios"
        itens={[
          {
            territorio_id: "municipio:1",
            nome: "Alfa",
            quantidade_produzida_t: 1000,
            area_colhida_ha: 1500,
            produtividade_t_ha: 50,
            participacao_area_pb: 1.5,
            situacao: "presente",
          },
          {
            territorio_id: "municipio:2",
            nome: "Beta",
            quantidade_produzida_t: null,
            area_colhida_ha: null,
            produtividade_t_ha: null,
            participacao_area_pb: null,
            situacao: "suprimido",
          },
        ]}
      />,
    );
    const tabela = screen.getByRole("table", { name: "Municípios" });
    expect(
      within(tabela)
        .getAllByRole("columnheader")
        .map((c) => c.textContent),
    ).toEqual(["Município", "Área colhida (ha)", "Participação", "Situação"]);
    const alfa = screen.getByRole("row", { name: /Alfa/ });
    expect(alfa).toHaveTextContent("1.500");
    expect(alfa).toHaveTextContent("1,50 %");
    const beta = screen.getByRole("row", { name: /Beta/ });
    expect(beta).toHaveTextContent("dado ausente");
    expect(beta).toHaveTextContent("Dado suprimido");
  });
});

function fonteDeTeste(extra: Partial<FonteMercado> = {}): FonteMercado {
  return {
    fonte_id: "bcb_sgs",
    nome: "Banco Central, PTAX",
    status: "ok",
    origem: "snapshot",
    coletado_em: "2026-11-30T19:19:59Z",
    defasagem_dias: 0,
    licenca: "livre",
    atribuicao: "BCB",
    url: "https://exemplo.invalido",
    nao_oficial: false,
    erro: null,
    dado_ate: "2026-11-30",
    ...extra,
  };
}
describe("SeloFonte", () => {
  it.each([
    [
      "snapshot",
      { origem: "snapshot" },
      "Snapshot",
      ["border-eixo", "text-neutro-dado-texto"],
    ],
    [
      "ao_vivo",
      { origem: "ao_vivo" },
      "Ao vivo",
      ["border-marca", "text-marca"],
    ],
    [
      "fora",
      { status: "falha" },
      "Fora do ar",
      ["border-abaixo-texto", "border-dashed", "text-abaixo-texto"],
    ],
  ] as const)(
    "estado %s mostra rótulo em texto e classes de token",
    (estado, extra, rotulo, classes) => {
      const { container } = render(
        <ul>
          <SeloFonte fonte={fonteDeTeste(extra)} />
        </ul>,
      );
      expect(
        container.querySelector(`[data-estado='${estado}']`),
      ).not.toBeNull();
      const selo = screen.getByText(rotulo);
      for (const classe of classes) expect(selo).toHaveClass(classe);
    },
  );
  it("mostra data do dado, defasagem e a data da coleta", () => {
    render(
      <ul>
        <SeloFonte
          fonte={fonteDeTeste({ defasagem_dias: 1, dado_ate: "2026-11-29" })}
        />
      </ul>,
    );
    expect(
      screen.getByText(
        "dado até 29/11/2026, defasagem de 1 dia. Coletado em 30/11/2026",
      ),
    ).toBeInTheDocument();
  });
  it("fonte fora do ar avisa em role status e diz que a tela segue", () => {
    render(
      <ul>
        <SeloFonte
          fonte={fonteDeTeste({ status: "falha", dado_ate: "2026-11-20" })}
        />
      </ul>,
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "Fonte fora do ar. O restante da tela segue com as demais fontes. Último dado de 20/11/2026.",
    );
  });
  it("fonte não oficial leva o aviso em texto", () => {
    render(
      <ListaFontes
        titulo="Fontes"
        fontes={[fonteDeTeste({ nao_oficial: true })]}
      />,
    );
    expect(screen.getByRole("list", { name: "Fontes" })).toBeInTheDocument();
    expect(screen.getByText("Fonte não oficial")).toBeInTheDocument();
  });
});
describe("TabelaEquivalente", () => {
  it("tem legenda, cabeçalhos de coluna e de linha", () => {
    render(
      <TabelaEquivalente
        legenda="Legenda"
        colunas={["Data", "Valor"]}
        linhas={[["01/01/2026", "1,00"]]}
      />,
    );
    const tabela = screen.getByRole("table", { name: "Legenda" });
    expect(within(tabela).getAllByRole("columnheader")).toHaveLength(2);
    expect(within(tabela).getByRole("rowheader")).toHaveTextContent(
      "01/01/2026",
    );
    expect(within(tabela).getByRole("cell")).toHaveTextContent("1,00");
  });
});
describe("Grafico", () => {
  it("tem texto alternativo, svg oculto da leitura e tabela atrás de Ver como tabela", () => {
    const { container } = render(
      <Grafico
        titulo="Título"
        alt="Resumo do gráfico"
        opcoes={{ marks: [] }}
        tabela={<p>conteúdo da tabela</p>}
      />,
    );
    const imagem = screen.getByRole("img", { name: "Resumo do gráfico" });
    expect(imagem.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelector("details summary")).toHaveTextContent(
      "Ver como tabela",
    );
    expect(
      screen.getByRole("heading", { level: 2, name: "Título" }),
    ).toBeInTheDocument();
  });
});
describe("GraficoSerie", () => {
  const serie = (
    id: string,
    rotulo: string,
    traco: "continuo" | "tracejado",
  ) => ({
    id,
    rotulo,
    cor: "marca" as const,
    traco,
    pontos: [
      { data: "2026-01-01", valor: 1 },
      { data: "2026-02-01", valor: 2 },
    ],
  });
  it("desenha uma linha por série, tracejada quando pedido, e rótulo no fim da linha", () => {
    const { container } = render(
      <GraficoSerie
        titulo="Séries"
        alt="Duas linhas"
        unidade="un"
        series={[
          serie("a", "Primeira", "continuo"),
          serie("b", "Segunda", "tracejado"),
        ]}
        formatarValor={(v) => `${v} un`}
        formatarData={(d) => d}
      />,
    );
    expect(
      container.querySelectorAll("svg [stroke-dasharray]").length,
    ).toBeGreaterThanOrEqual(1);
    expect(container.querySelector("svg")).toHaveTextContent("Primeira");
    expect(container.querySelector("svg")).toHaveTextContent("Segunda");
  });
  it("a tabela equivalente traz uma coluna por série e marca ausente sem zerar", () => {
    render(
      <GraficoSerie
        titulo="Séries"
        alt="Duas linhas"
        unidade="un"
        series={[
          serie("a", "Primeira", "continuo"),
          {
            ...serie("b", "Segunda", "tracejado"),
            pontos: [{ data: "2026-01-01", valor: 5 }],
          },
        ]}
        formatarValor={(v) => `${v} un`}
        formatarData={(d) => d}
      />,
    );
    const tabela = screen.getByRole("table", { name: "Séries (un)" });
    expect(
      within(tabela)
        .getAllByRole("columnheader")
        .map((c) => c.textContent),
    ).toEqual(["Data", "Primeira", "Segunda"]);
    expect(screen.getByRole("row", { name: /2026-02-01/ })).toHaveTextContent(
      "dado ausente",
    );
  });
});
describe("GraficoBarras", () => {
  it("mostra o valor de cada barra no gráfico e na tabela", () => {
    const { container } = render(
      <GraficoBarras
        titulo="Países"
        alt="Barras"
        unidade="mil t"
        barras={[
          { rotulo: "Brasil", valor: 40, destaque: true },
          { rotulo: "Índia", valor: 30, destaque: false },
        ]}
        formatarValor={(v) => `${v} mil`}
      />,
    );
    expect(container.querySelector("svg")).toHaveTextContent("Brasil");
    expect(container.querySelector("svg")).toHaveTextContent("40 mil");
    expect(screen.getByRole("row", { name: /Índia/ })).toHaveTextContent(
      "30 mil",
    );
  });
});
describe("Logo", () => {
  it("símbolo sozinho tem nome acessível e usa só tokens", () => {
    const { container } = render(<Logo variante="simbolo" />);
    const simbolo = screen.getByRole("img", { name: "CanaVis" });
    expect(simbolo).toBe(container.querySelector("svg"));
    const preenchimentos = [...container.querySelectorAll("path")].map((p) =>
      p.getAttribute("fill"),
    );
    expect(new Set(preenchimentos)).toEqual(
      new Set(["var(--color-marca)", "var(--color-laranja-marca)"]),
    );
  });
  it("logo completa esconde o símbolo e escreve Cana em verde e Vis em laranja", () => {
    const { container } = render(<Logo />);
    expect(container.querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    expect(screen.getByText("Cana")).toHaveClass("text-marca");
    expect(screen.getByText("Vis")).toHaveClass("text-laranja-marca");
    expect(container).toHaveTextContent("CanaVis");
  });
  it.each([
    ["pequeno", "size-6"],
    ["medio", "size-9"],
    ["grande", "size-14"],
  ] as const)("tamanho %s do símbolo", (tamanho, classe) => {
    const { container } = render(<SimboloCanaVis tamanho={tamanho} />);
    expect(container.querySelector("svg")).toHaveClass(classe);
  });
});
describe("ControleSegmentado", () => {
  const opcoes = [
    { valor: "3m", rotulo: "3 meses" },
    { valor: "12m", rotulo: "12 meses" },
  ];
  it("é um radiogroup rotulado, marca o valor e avisa a escolha", () => {
    const aoMudar = vi.fn();
    render(
      <ControleSegmentado
        rotulo="Período"
        opcoes={opcoes}
        valor="12m"
        onChange={aoMudar}
      />,
    );
    const grupo = screen.getByRole("radiogroup", { name: "Período" });
    expect(
      within(grupo).getByRole("radio", { name: "12 meses" }),
    ).toBeChecked();
    expect(
      within(grupo).getByRole("radio", { name: "3 meses" }),
    ).not.toBeChecked();
    fireEvent.click(within(grupo).getByRole("radio", { name: "3 meses" }));
    expect(aoMudar).toHaveBeenCalledWith("3m");
  });
  it("não aceita className nem style", () => {
    expectTypeOf<
      ComponentProps<typeof ControleSegmentado>
    >().not.toHaveProperty("className");
    expectTypeOf<
      ComponentProps<typeof ControleSegmentado>
    >().not.toHaveProperty("style");
  });
});
describe("Kpi com variação", () => {
  it.each([
    ["alta", 3.8, "+3,8 %", "▲", "text-marca", "Alta de"],
    ["queda", -2.1, "-2,1 %", "▼", "text-abaixo-texto", "Queda de"],
    ["estavel", 0, "0,0 %", "■", "text-neutro-dado-texto", "Estável,"],
  ] as const)(
    "direção %s traz seta, sinal e texto além da cor",
    (sentido, valor, texto, seta, cor, palavra) => {
      const { container } = render(
        <Kpi
          rotulo="Dólar"
          valor="R$ 5,55"
          unidade="por dólar"
          variacao={{ valor, texto, contexto: " em 12 meses" }}
        />,
      );
      const direcao = container.querySelector(`[data-direcao='${sentido}']`);
      expect(direcao).toHaveClass(cor);
      expect(direcao).toHaveTextContent(seta);
      expect(direcao).toHaveTextContent(texto);
      expect(direcao).toHaveTextContent(palavra);
      expect(direcao).toHaveTextContent("em 12 meses");
      expect(container.querySelector("[aria-hidden='true']")).toHaveTextContent(
        seta,
      );
      expect(screen.getByText("por dólar")).toBeInTheDocument();
      expect(container.querySelector("[data-kpi]")).toHaveTextContent(
        "R$ 5,55",
      );
    },
  );
});
describe("Grade, CabecalhoPagina e Faixa", () => {
  it.each([
    ["indicadores", "lg:grid-cols-4"],
    ["pares", "xl:grid-cols-2"],
  ] as const)("Grade %s", (colunas, classe) => {
    render(<Grade colunas={colunas} data-testid="grade" />);
    expect(screen.getByTestId("grade")).toHaveClass("grid", classe);
  });
  it("CabecalhoPagina junta sobretítulo, título h1 e subtítulo", () => {
    render(
      <CabecalhoPagina
        sobretitulo="Mercado internacional"
        titulo="O açúcar subiu"
      >
        <p>Recorte de 12 meses.</p>
      </CabecalhoPagina>,
    );
    expect(
      screen.getByRole("heading", { level: 1, name: "O açúcar subiu" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Mercado internacional")).toBeInTheDocument();
    expect(screen.getByText("Recorte de 12 meses.")).toBeInTheDocument();
  });
  it("CabecalhoPagina dispensa sobretítulo e subtítulo", () => {
    render(<CabecalhoPagina titulo="Só título" />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Só título" }),
    ).toBeInTheDocument();
  });
  it("Faixa limita a largura ao conteúdo", () => {
    render(<Faixa data-testid="faixa" />);
    expect(screen.getByTestId("faixa")).toHaveClass("max-w-conteudo");
  });
});
describe("Casca", () => {
  it("monta cabeçalho, conteúdo e rodapé com link para pular ao conteúdo", () => {
    render(
      <Casca cabecalho={<header>topo</header>} rodape={<footer>fim</footer>}>
        <main id="conteudo">corpo</main>
      </Casca>,
    );
    expect(
      screen.getByRole("link", { name: "Ir para o conteúdo" }),
    ).toHaveAttribute("href", "#conteudo");
    expect(screen.getByRole("banner")).toHaveTextContent("topo");
    expect(screen.getByRole("contentinfo")).toHaveTextContent("fim");
  });
});
describe("RodapeFonte e estados de carregamento", () => {
  it("lista cada fonte com estado e data do dado", () => {
    render(
      <RodapeFonte
        fontes={[
          fonteDeTeste({ dado_ate: "2026-11-29" }),
          fonteDeTeste({ fonte_id: "y", nome: "Yahoo", origem: "ao_vivo" }),
        ]}
      />,
    );
    const lista = screen.getByRole("list", { name: "Fontes deste gráfico" });
    expect(within(lista).getAllByRole("listitem")).toHaveLength(2);
    expect(lista).toHaveTextContent(
      "Banco Central, PTAX · snapshot, dado até 29/11/2026",
    );
    expect(lista).toHaveTextContent("Yahoo · ao vivo");
  });
  it("não renderiza nada sem fontes", () => {
    const { container } = render(<RodapeFonte fontes={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
  it("Carregando reserva a altura de um gráfico", () => {
    render(<Carregando altura="grafico" />);
    expect(screen.getByRole("status")).toHaveClass("min-h-64");
  });
});

describe("GraficoRanking", () => {
  const itens = [
    { id: "a", rotulo: "Alfa", valor: 40, texto: "+40,00 %", destaque: true },
    { id: "b", rotulo: "Beta", valor: -20, texto: "-20,00 %" },
    { id: "c", rotulo: "Gama", valor: 0, texto: "0 · sem produção" },
    { id: "d", rotulo: "Delta", valor: null, texto: "sem informação", ausente: true },
  ];
  it("desenha barra divergente com zero no centro, sinal no texto e rótulo de direção", () => {
    const { container } = render(
      <GraficoRanking
        titulo="Quem está acima ou abaixo?"
        alt="Barras por UF"
        unidade="desvio (%)"
        colunaRotulo="UF"
        itens={itens}
        divergente
        eixo={{ esquerda: "abaixo", direita: "acima" }}
      />,
    );
    const svg = container.querySelector("svg");
    expect(svg).toHaveTextContent("+40,00 %");
    expect(svg).toHaveTextContent("-20,00 %");
    expect(svg).toHaveTextContent("← abaixo");
    expect(svg).toHaveTextContent("acima →");
    expect(
      screen.getByRole("heading", { level: 2, name: "Quem está acima ou abaixo?" }),
    ).toBeInTheDocument();
  });
  it("ausente aparece hachurado e com texto próprio, e zero registrado continua sendo zero", () => {
    const { container } = render(
      <GraficoRanking
        titulo="Ausente x zero"
        alt="Barras"
        unidade="ha"
        colunaRotulo="Município"
        itens={itens}
      />,
    );
    const svg = container.querySelector("svg");
    expect(svg?.innerHTML).toContain("url(#hachura-ausente)");
    expect(svg).toHaveTextContent("sem informação");
    expect(svg).toHaveTextContent("0 · sem produção");
    expect(screen.getByRole("row", { name: /Delta/ })).toHaveTextContent("sem informação");
    expect(screen.getByRole("row", { name: /Gama/ })).toHaveTextContent("0 · sem produção");
  });
  it("referência trocada muda os valores e a tabela equivalente", () => {
    const base = { titulo: "Ref", alt: "Barras", unidade: "%", colunaRotulo: "UF" };
    const { rerender } = render(
      <GraficoRanking {...base} itens={[{ id: "a", rotulo: "Alfa", valor: 3.41, texto: "+3,41 %" }]} />,
    );
    expect(screen.getByRole("row", { name: /Alfa/ })).toHaveTextContent("+3,41 %");
    rerender(
      <GraficoRanking {...base} itens={[{ id: "a", rotulo: "Alfa", valor: -16.96, texto: "-16,96 %" }]} />,
    );
    expect(screen.getByRole("row", { name: /Alfa/ })).toHaveTextContent("-16,96 %");
    expect(screen.queryByText("+3,41 %")).toBeNull();
  });
  it("clique na barra e botão da tabela chamam aoSelecionar e o ícone (i) explica", () => {
    const aoSelecionar = vi.fn();
    const { container } = render(
      <GraficoRanking
        titulo="Clicável"
        alt="Barras"
        unidade="%"
        colunaRotulo="UF"
        itens={itens}
        aoSelecionar={aoSelecionar}
        clicavel="Clique em uma barra para abrir."
      />,
    );
    const linhas = container.querySelectorAll('.linhas-clicaveis rect');
    expect(linhas).toHaveLength(itens.length);
    fireEvent.click(linhas[1] as Element);
    expect(aoSelecionar).toHaveBeenCalledWith("b");
    fireEvent.click(screen.getByRole("button", { name: "Abrir Alfa" }));
    expect(aoSelecionar).toHaveBeenCalledWith("a");
    expect(screen.getByText("Clique em uma barra para abrir.")).toBeInTheDocument();
  });
  it("base pequena: uma única barra continua legível", () => {
    render(
      <GraficoRanking
        titulo="Base pequena"
        alt="Uma barra"
        unidade="ha"
        colunaRotulo="Município"
        itens={[{ id: "a", rotulo: "Único", valor: 100, texto: "100 ha" }]}
      />,
    );
    expect(screen.getByRole("row", { name: /Único/ })).toHaveTextContent("100 ha");
  });
});
describe("GraficoSerieAnual", () => {
  const pontos = [
    { ano: 2003, valor: 10 },
    { ano: 2004, valor: null },
    { ano: 2005, valor: 14 },
  ];
  it("liga os pontos por linha reta, hachura o ano sem informação e não preenche com zero", () => {
    const { container } = render(
      <GraficoSerieAnual
        titulo="Série"
        alt="Linha"
        unidade="t/ha"
        rotuloSerie="Paraíba"
        pontos={pontos}
        formatarValor={(v) => `${v} t/ha`}
        destaque={{ ano: 2005, rotulo: "2005: 14" }}
        marco={{ ano: 2004, rotulo: "marco" }}
      />,
    );
    const svg = container.querySelector("svg");
    expect(svg?.innerHTML).toContain("url(#hachura-ausente)");
    expect(svg).toHaveTextContent("2005: 14");
    expect(svg).toHaveTextContent("marco");
    expect(screen.getByRole("row", { name: /2004/ })).toHaveTextContent("sem informação");
    expect(screen.getByRole("row", { name: /2003/ })).toHaveTextContent("10 t/ha");
  });
  it("mostra zero registrado como zero na tabela", () => {
    render(
      <GraficoSerieAnual
        titulo="Área"
        alt="Linha"
        unidade="ha"
        rotuloSerie="Município"
        pontos={[{ ano: 2003, valor: 0, situacao: "sem_producao" }]}
        formatarValor={(v) => `${v} ha`}
        baseZero
      />,
    );
    expect(screen.getByRole("row", { name: /2003/ })).toHaveTextContent("0 ha (sem produção)");
  });
});
describe("GraficoInclinacao", () => {
  it("diz a classe em texto, não só pela cor", () => {
    const { container } = render(
      <GraficoInclinacao
        titulo="Tendência"
        alt="Inclinação"
        unidade="t/ha por ano"
        linhas={[
          {
            id: "com",
            rotulo: "2014–2023",
            valor: 0.5,
            inferior: -0.2,
            superior: 1.2,
            classe: "estavel",
            texto: "■ estável · +0,5",
          },
          {
            id: "sem",
            rotulo: "sem estimativa",
            valor: null,
            inferior: null,
            superior: null,
            classe: "indefinida",
            texto: "sem estimativa",
            oco: true,
          },
        ]}
      />,
    );
    expect(container.querySelector("svg")).toHaveTextContent("estável");
    expect(screen.getByRole("row", { name: /2014/ })).toHaveTextContent("■ estável");
    expect(screen.getAllByRole("row", { name: /sem estimativa/ })[0]).toHaveTextContent("sem informação");
  });
});
describe("TabelaPares, PainelInsights, Secao e Fila", () => {
  it("TabelaPares marca a linha em foco para leitor de tela", () => {
    render(
      <TabelaPares
        legenda="Pares"
        colunaValor="Produtividade"
        linhas={[
          { id: "a", nome: "Alfa", grupo: "media escala", valor: "60 t/ha", destaque: true },
          { id: "b", nome: "Beta", grupo: "media escala", valor: "50 t/ha" },
        ]}
      />,
    );
    expect(screen.getByRole("row", { name: /Alfa/ })).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("row", { name: /Alfa/ })).toHaveTextContent("(em foco)");
    expect(screen.getByRole("row", { name: /Beta/ })).not.toHaveAttribute("aria-current");
  });
  it("PainelInsights mostra os textos e a regra em Por que vejo isto?", () => {
    const itens = ["R01", "R02", "R03"].map((regra_id) => ({
      regra_id,
      funcao: "descrever" as const,
      texto: `Texto ${regra_id}.`,
      severidade: "info" as const,
      evidencias: {},
      limitacoes: regra_id === "R03" ? ["Limite."] : [],
    }));
    const { container } = render(<PainelInsights insights={{ itens }} />);
    expect(container.querySelector(".leitura")).toHaveTextContent("Texto R02.");
    expect(container.querySelector(".leitura")).not.toHaveTextContent("Texto R03.");
    expect(screen.getByText("Por que vejo isto?")).toBeInTheDocument();
    expect(container.querySelector("details")).toHaveTextContent("Regra R03");
    expect(container.querySelector("details")).toHaveTextContent("Limitações: Limite.");
  });
  it("PainelInsights sem itens não ocupa espaço", () => {
    const { container } = render(<PainelInsights insights={{ itens: [] }} />);
    expect(container).toBeEmptyDOMElement();
  });
  it("Secao rotula a região e Fila lista links", () => {
    render(
      <Secao rotulo="Evidência">
        <Fila>
          <span>acao</span>
        </Fila>
        <ListaFila rotulo="Itens" itens={[{ id: "1", conteudo: "Um" }]} />
      </Secao>,
    );
    expect(screen.getByRole("region", { name: "Evidência" })).toBeInTheDocument();
    expect(within(screen.getByRole("list", { name: "Itens" })).getByText("Um")).toBeInTheDocument();
  });
  it("Kpi marcado destaca o cartão e diz o motivo", () => {
    const { container } = render(
      <Kpi rotulo="Contra o grupo" valor="+3,41 %" marcado="Medida do gráfico abaixo" />,
    );
    expect(container.firstElementChild).toHaveClass("ring-2");
    expect(screen.getByText("Medida do gráfico abaixo")).toBeInTheDocument();
  });
});
describe("TabelaMunicipios com produtividade informativa", () => {
  it("mostra suprimido com hachura e zero registrado como 0, sem ranking de produtividade", () => {
    const base = {
      quantidade_produzida_t: null,
      produtividade_t_ha: null,
      participacao_area_pb: null,
    };
    const { container } = render(
      <TabelaMunicipios
        legenda="Municípios"
        comProdutividade
        itens={[
          { ...base, territorio_id: "municipio:1", nome: "Zero", area_colhida_ha: 0, situacao: "sem_producao" },
          { ...base, territorio_id: "municipio:2", nome: "Oculto", area_colhida_ha: null, situacao: "suprimido" },
        ]}
      />,
    );
    expect(screen.getByRole("row", { name: /Zero/ })).toHaveTextContent("0");
    expect(screen.getByRole("row", { name: /Zero/ })).toHaveTextContent("Sem produção");
    expect(screen.getByRole("row", { name: /Oculto/ })).toHaveTextContent("Dado suprimido");
    expect(container.querySelectorAll(".hachura-ausente")).toHaveLength(1);
    expect(screen.getByRole("columnheader", { name: /informativa/ })).toBeInTheDocument();
  });
});

const LEITURA = {
  regra_id: "R17",
  funcao: "destacar",
  texto: "Com a meta de 70,00 t/ha, faltaram 5,31 t/ha.",
  limitacoes: ["A meta foi atingida em 0 de 11 anos."],
  evidencias: { meta_t_ha: 70, ano: 2023 },
};
describe("PainelLeitura completo", () => {
  it("é região aria-live polite com texto, limitações e Por que vejo isto?", () => {
    const { container } = render(<PainelLeitura variante="completo" itens={[LEITURA]} />);
    expect(container.querySelector("[aria-live='polite']")).not.toBeNull();
    expect(container.querySelector(".leitura")).toHaveTextContent(
      "Com a meta de 70,00 t/ha, faltaram 5,31 t/ha. A meta foi atingida em 0 de 11 anos.",
    );
    expect(screen.getByText("Por que vejo isto?")).toBeInTheDocument();
    expect(screen.getByText(/Regra R17/)).toBeInTheDocument();
    expect(screen.getByText(/Evidências: Meta: 70 t\/ha; Ano: 2023\./)).toBeInTheDocument();
  });
  it("mostra só os itens visíveis no texto e todos no Por que vejo isto?", () => {
    const outro = { ...LEITURA, regra_id: "R18", texto: "Segundo texto.", limitacoes: [] };
    const terceiro = { ...LEITURA, regra_id: "R19", texto: "Terceiro texto.", limitacoes: [] };
    const { container } = render(
      <PainelLeitura variante="completo" itens={[LEITURA, outro, terceiro]} visiveis={1} />,
    );
    expect(container.querySelectorAll(".leitura p")).toHaveLength(1);
    expect(screen.getByText(/Terceiro texto\./)).toBeInTheDocument();
  });
  it("não renderiza nada sem itens", () => {
    const { container } = render(<PainelLeitura variante="completo" itens={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
  it("a variante de texto também é aria-live polite", () => {
    render(<PainelLeitura>texto</PainelLeitura>);
    expect(screen.getByText("texto")).toHaveAttribute("aria-live", "polite");
  });
});
describe("CartaoCenario", () => {
  it("destaca o cenário ativo com borda, sem trocar a cor do dado", () => {
    const { container } = render(
      <CartaoCenario
        etiqueta="Seu cenário"
        rotulo="meta informada"
        valor="70,00 t/ha"
        ativo
        detalhes={[{ rotulo: "Distância", valor: "-5,31 t/ha" }]}
        leitura={LEITURA}
      />,
    );
    expect(container.querySelector("[data-cartao='ativo']")).toHaveClass("border-marca", "ring-2");
    expect(screen.getByRole("heading", { level: 2, name: "Seu cenário · meta informada" })).toBeInTheDocument();
    expect(screen.getByText("70,00 t/ha")).toHaveAttribute("data-valor");
    expect(screen.getByText(/Distância:/)).toBeInTheDocument();
    expect(screen.getByText("A meta foi atingida em 0 de 11 anos.")).toBeInTheDocument();
  });
  it("o cenário comparado não tem realce", () => {
    const { container } = render(
      <CartaoCenario etiqueta="Base" rotulo="grupo" valor="62,56 t/ha" detalhes={[]} leitura={LEITURA} />,
    );
    expect(container.querySelector("[data-cartao='comparado']")).not.toHaveClass("ring-2");
  });
});
describe("CartaoPrioridade", () => {
  it("mostra posição, texto, limitações, ação e Por que vejo isto?", () => {
    render(
      <CartaoPrioridade posicao={2} titulo="Meta" leitura={LEITURA}>
        <a href="/cenarios">Simular outras metas</a>
      </CartaoPrioridade>,
    );
    expect(screen.getByRole("heading", { level: 2, name: "Caso 2 · Meta" })).toBeInTheDocument();
    expect(screen.getByText(/Ação sugerida:/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Simular outras metas" })).toBeInTheDocument();
    expect(screen.getByText("Por que vejo isto?")).toBeInTheDocument();
  });
});
