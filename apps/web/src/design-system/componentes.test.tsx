import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRouter,
} from "@tanstack/react-router";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import type { ComponentProps, ReactNode } from "react";
import { afterEach, describe, expect, expectTypeOf, it, vi } from "vitest";
import { AvisoAjuste } from "@/components/dados/aviso-ajuste";
import { ChipFiltro } from "@/components/dados/chip-filtro";
import { EstadoDaVisao } from "@/components/dados/estado-da-visao";
import { SeloCenario } from "@/components/dados/selo-cenario";
import { TabelaMunicipios } from "@/components/dados/tabela-municipios";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Carregando,
  ErroCarga,
  EstadoAusente,
  EstadoVazio,
  LIMITE_DEMORA_MS,
  TEXTO_VAZIO,
} from "@/components/dados/estado-consulta";
import { DefinicoesDaTela } from "@/components/dados/definicoes-da-tela";
import {
  CartaoLimitacao,
  FichaFonte,
  FichaIndicador,
  AtualizacaoDosDados,
  FichaParametro,
  IndiceIndicadores,
  SumarioMetodologia,
} from "@/components/dados/metodologia";
import { ErroGlobal, PaginaNaoEncontrada } from "@/components/dados/pagina-erro";
import { ListaDescricao } from "@/components/ui/lista-descricao";
import { INDICADORES_POR_ROTA } from "@/lib/definicoes";
import { METODOLOGIA } from "@/test/api-falsa";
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
import { GraficoMapa } from "@/components/ui/grafico-mapa";
import { GraficoDispersao } from "@/components/ui/grafico-dispersao";
import { GraficoMultiplos } from "@/components/ui/grafico-multiplos";
import { InterpretacaoModelo } from "@/components/dados/interpretacao-modelo";
import { GraficoSlope } from "@/components/ui/grafico-slope";
import { LegendaGrafico } from "@/components/ui/legenda-grafico";
import { Pilha } from "@/components/ui/pilha";
import { VerMais } from "@/components/ui/ver-mais";
import { linhasDePosicao } from "@/lib/slope";
import { GraficoSerieAnual } from "@/components/ui/grafico-serie-anual";
import { ESTILO_GRAFICO, Grafico } from "@/components/ui/grafico";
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
import { NomeTecnico } from "@/components/ui/nome-tecnico";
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

describe("NomeTecnico", () => {
  it("mostra o nome técnico em texto secundário pequeno e marca o elemento", () => {
    render(<NomeTecnico nome="Theil-Sen" />);
    const nome = screen.getByText("Nome técnico: Theil-Sen");
    expect(nome).toHaveAttribute("data-nome-tecnico");
    expect(nome).toHaveClass("text-texto-secundario", "text-sm");
  });
  it("não aceita className nem style", () => {
    expectTypeOf<ComponentProps<typeof NomeTecnico>>().not.toHaveProperty("className");
    expectTypeOf<ComponentProps<typeof NomeTecnico>>().not.toHaveProperty("style");
  });
});
describe("Texto", () => {
  it.each([
    ["padrao", "base", ["text-texto", "text-base", "leading-normal"]],
    ["secundario", "pequeno", ["text-texto-secundario", "text-sm", "leading-normal"]],
    ["erro", "base", ["text-abaixo-texto", "text-base"]],
    ["marca", "leitura", ["text-marca", "text-lg", "leading-relaxed"]],
  ] as const)("tom %s e tamanho %s", (tom, tamanho, classes) => {
    render(
      <Texto tom={tom} tamanho={tamanho}>
        conteúdo
      </Texto>,
    );
    const texto = screen.getByText("conteúdo");
    expect(texto).toHaveClass("font-normal");
    for (const classe of classes) expect(texto).toHaveClass(classe);
  });

  it("centraliza destaque, peso, números e elemento semântico", () => {
    render(
      <Texto como="summary" tamanho="destaque" peso="negrito" numerico interativo>
        77,90 t/ha
      </Texto>,
    );
    expect(screen.getByText("77,90 t/ha")).toHaveClass(
      "text-destaque",
      "leading-none",
      "tracking-tight",
      "font-bold",
      "num",
      "cursor-pointer",
    );
    expect(screen.getByText("77,90 t/ha").tagName).toBe("SUMMARY");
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
  it("PainelLeitura usa o painel visual e a variante semântica de leitura", () => {
    render(<PainelLeitura>texto</PainelLeitura>);
    const texto = screen.getByText("texto");
    expect(texto).toHaveClass("text-lg", "leading-relaxed");
    expect(texto.parentElement).toHaveClass("leitura");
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
    expect(screen.getByText("Filtros desta tela")).toBeInTheDocument();
    expect(screen.getByText("Referência").nextElementSibling).toHaveTextContent(
      "Seleção",
    );
    expect(screen.getByText("Ano").nextElementSibling).toHaveTextContent(
      "2021",
    );
    expect(screen.getByText("Meta").nextElementSibling).toHaveTextContent(
      "65 t/ha",
    );
    expect(screen.getByText("Porte das UFs").nextElementSibling).toHaveTextContent(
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
    expect(beta).toHaveTextContent("Dado não divulgado");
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
      "Cópia salva",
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
      const rotuloDoSelo = screen.getByText(rotulo);
      for (const classe of classes) {
        const elemento = classe.startsWith("border-") ? rotuloDoSelo.parentElement : rotuloDoSelo;
        expect(elemento).toHaveClass(classe);
      }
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
        "dado até 29/11/2026, 1 dia de atraso. Coletado em 30/11/2026",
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
  it("centraliza a família e a escala dos textos SVG", () => {
    expect(ESTILO_GRAFICO).toEqual({
      fontFamily: "var(--font-sans)",
      fontSize: "var(--text-sm)",
      background: "transparent",
    });
  });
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
  it("símbolo sozinho usa o SVG final com nome acessível", () => {
    const { container } = render(<Logo variante="simbolo" />);
    const simbolo = screen.getByRole("img", { name: "CanaVis" });
    expect(simbolo).toBe(container.querySelector('img[src="/marca/cana.svg"]'));
    expect(simbolo.getAttribute("src")).not.toContain("docs");
  });
  it("logo completa usa a assinatura horizontal final", () => {
    render(<Logo />);
    expect(screen.getByRole("img", { name: "CanaVis" })).toHaveAttribute(
      "src",
      "/marca/canavis.png",
    );
  });
  it.each([
    ["pequeno", "w-6"],
    ["medio", "w-9"],
    ["grande", "w-14"],
  ] as const)("tamanho %s do símbolo", (tamanho, classe) => {
    const { container } = render(<SimboloCanaVis tamanho={tamanho} />);
    expect(container.querySelector("img")).toHaveClass(classe);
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
      expect(direcao?.querySelector(`.${cor}`)).not.toBeNull();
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
      "Banco Central, PTAX · cópia salva, dado até 29/11/2026",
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
  it("usa o sentido da comparação para cor, tooltip e tabela quando as barras são positivas", () => {
    const { container } = render(
      <GraficoRanking
        titulo="Produtividade"
        alt="Barras"
        unidade="Produtividade e diferença para o Brasil"
        colunaRotulo="UF"
        itens={[
          {
            id: "sp",
            rotulo: "São Paulo",
            valor: 80.07,
            texto: "+2,17 t/ha",
            textoAcessivel: "80,07 t/ha; 2,17 t/ha acima da média nacional ponderada",
            sentido: "acima",
          },
          {
            id: "pb",
            rotulo: "Paraíba",
            valor: 64.69,
            texto: "-13,21 t/ha",
            textoAcessivel: "64,69 t/ha; 13,21 t/ha abaixo da média nacional ponderada",
            sentido: "abaixo",
          },
        ]}
        cor="sinal"
        aoSelecionar={vi.fn()}
      />,
    );
    const svg = container.querySelector("svg");
    expect(svg?.innerHTML).toContain("var(--color-marca)");
    expect(svg?.innerHTML).toContain("var(--color-abaixo)");
    expect(screen.getByRole("row", { name: /São Paulo/ })).toHaveTextContent(
      "80,07 t/ha; 2,17 t/ha acima da média nacional ponderada",
    );
    expect(screen.getByRole("row", { name: /Paraíba/ })).toHaveTextContent(
      "64,69 t/ha; 13,21 t/ha abaixo da média nacional ponderada",
    );
    expect(svg?.querySelectorAll("title")[1]).toHaveTextContent(
      "Paraíba: 64,69 t/ha; 13,21 t/ha abaixo da média nacional ponderada",
    );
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
          { id: "a", nome: "Alfa", grupo: "médio porte", valor: "60 t/ha", destaque: true },
          { id: "b", nome: "Beta", grupo: "médio porte", valor: "50 t/ha" },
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
    expect(container.querySelector(".leitura p")).toHaveClass("text-lg", "leading-relaxed");
    expect(screen.getByText("Por que vejo isto?")).toHaveClass("text-sm", "font-semibold");
    expect(container.querySelector("details")).toHaveTextContent("Datas das fontes");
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
    expect(screen.getByRole("row", { name: /Oculto/ })).toHaveTextContent("Dado não divulgado");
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
    expect(screen.getByText(/Meta do cenário/)).toBeInTheDocument();
    expect(screen.getByText(/Números usados: Meta: 70 t\/ha; Ano: 2023\./)).toBeInTheDocument();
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
    expect(screen.getByText("texto").parentElement).toHaveAttribute("aria-live", "polite");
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

function comRouter(conteudo: ReactNode) {
  const raiz = createRootRoute({ component: () => conteudo });
  const router = createRouter({
    routeTree: raiz,
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}
describe("estados: carregando", () => {
  afterEach(() => vi.useRealTimers());
  it("a linha leva o ponto pulsante que respeita prefers-reduced-motion", () => {
    render(<Carregando />);
    const ponto = screen.getByRole("status").querySelector("span");
    expect(ponto).toHaveClass("animate-pulse", "motion-reduce:animate-none");
  });
  it("o esqueleto de gráfico reserva a altura e tem barras que respeitam prefers-reduced-motion", () => {
    render(<Carregando altura="grafico" />);
    const estado = screen.getByRole("status");
    expect(estado).toHaveAttribute("data-esqueleto", "grafico");
    expect(estado).toHaveClass("min-h-64");
    const barras = estado.querySelectorAll("[aria-hidden='true'] > div");
    expect(barras.length).toBeGreaterThan(2);
    for (const barra of barras) {
      expect(barra).toHaveClass("animate-pulse", "motion-reduce:animate-none");
    }
  });
  it("antes de 8 s não mostra aviso nem botão", () => {
    vi.useFakeTimers();
    render(<Carregando aoTentarDeNovo={() => undefined} />);
    act(() => {
      vi.advanceTimersByTime(LIMITE_DEMORA_MS - 1);
    });
    expect(screen.queryByText(/Está demorando/)).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });
  it("após 8 s mostra o aviso e o botão Tentar de novo", () => {
    vi.useFakeTimers();
    const refazer = vi.fn();
    render(<Carregando altura="grafico" aoTentarDeNovo={refazer} />);
    act(() => {
      vi.advanceTimersByTime(LIMITE_DEMORA_MS);
    });
    expect(screen.getByText("Está demorando mais do que o normal. Os dados ainda podem chegar.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(refazer).toHaveBeenCalledTimes(1);
  });
  it("sem ação de nova tentativa mostra só o aviso", () => {
    vi.useFakeTimers();
    render(<Carregando limiteMs={100} />);
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(screen.getByText(/Está demorando/)).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
describe("estados: erro, vazio e ausente", () => {
  it("ErroCarga oferece Tentar de novo quando recebe a ação", () => {
    const refazer = vi.fn();
    render(<ErroCarga mensagem="Falhou." aoTentarDeNovo={refazer} />);
    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(refazer).toHaveBeenCalledTimes(1);
  });
  it("ErroCarga sem ação não mostra botão", () => {
    render(<ErroCarga />);
    expect(screen.queryByRole("button")).toBeNull();
  });
  it("EstadoVazio traz a frase fixa e a sugestão do backend com ação", () => {
    const aplicar = vi.fn();
    render(
      <EstadoVazio sugestao={{ texto: "Sem a área mínima, há 25 municípios.", acao: "Remover a área mínima", aoAplicar: aplicar }} />,
    );
    const estado = screen.getByRole("status");
    expect(estado).toHaveAttribute("data-estado", "vazio");
    expect(TEXTO_VAZIO).toBe("Nenhum registro atende a esta combinação de filtros");
    expect(estado).toHaveTextContent(TEXTO_VAZIO);
    expect(estado).toHaveTextContent("Sem a área mínima, há 25 municípios.");
    fireEvent.click(screen.getByRole("button", { name: "Remover a área mínima" }));
    expect(aplicar).toHaveBeenCalledTimes(1);
  });
  it("EstadoVazio sem sugestão mostra só a frase e o complemento", () => {
    render(<EstadoVazio>Troque o ano.</EstadoVazio>);
    expect(screen.getByRole("status")).toHaveTextContent(`${TEXTO_VAZIO}Troque o ano.`);
    expect(screen.queryByRole("button")).toBeNull();
  });
  it("EstadoAusente nomeia o que falta e aceita o caminho de volta", () => {
    render(
      <EstadoAusente titulo="Não encontramos a UF XX">
        <a href="/">Ir para o Panorama</a>
      </EstadoAusente>,
    );
    expect(screen.getByRole("status")).toHaveAttribute("data-estado", "ausente");
    expect(screen.getByText("Não encontramos a UF XX")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ir para o Panorama" })).toBeInTheDocument();
  });
});
describe("páginas de erro", () => {
  it("PaginaNaoEncontrada é um h1 amigável com caminhos para os dados e a metodologia", async () => {
    comRouter(<PaginaNaoEncontrada />);
    expect(await screen.findByRole("heading", { level: 1, name: "Não encontramos esta página" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ir para o Panorama" })).toHaveAttribute("href", expect.stringMatching(/^\/(\?.*)?$/));
    expect(screen.getByRole("link", { name: "Metodologia" })).toHaveAttribute("href", expect.stringMatching(/^\/metodologia/));
  });
  it("ErroGlobal avisa, oferece Tentar de novo e esconde o detalhe técnico num details", async () => {
    const refazer = vi.fn();
    comRouter(<ErroGlobal error={new Error("quebrou")} reset={refazer} />);
    expect(await screen.findByRole("heading", { level: 1, name: "Esta tela não conseguiu abrir" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(refazer).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Detalhe técnico").closest("details")).toHaveTextContent("quebrou");
  });
  it("ErroGlobal aceita erro que não é Error", async () => {
    comRouter(<ErroGlobal error="texto solto" reset={() => undefined} />);
    expect(await screen.findByText("texto solto")).toBeInTheDocument();
  });
});
describe("Titulo, Secao, Grade e ListaDescricao novos", () => {
  it("Titulo nível 3 é h3 maior que o secundário", () => {
    render(<Titulo nivel={3}>Ficha</Titulo>);
    expect(screen.getByRole("heading", { level: 3 })).toHaveClass("text-lg", "text-texto");
  });
  it("Secao com comoTitulo vira região com h2 e âncora", () => {
    render(
      <Secao id="fontes" rotulo="Fontes e licenças" comoTitulo>
        conteúdo
      </Secao>,
    );
    const regiao = screen.getByRole("region", { name: "Fontes e licenças" });
    expect(regiao).toHaveAttribute("id", "fontes");
    expect(screen.getByRole("heading", { level: 2, name: "Fontes e licenças" })).toHaveAttribute("id", "fontes-titulo");
  });
  it("Secao padrão segue com rótulo decorativo", () => {
    render(<Secao rotulo="Evidência">conteúdo</Secao>);
    expect(screen.getByRole("region", { name: "Evidência" })).toBeInTheDocument();
    expect(screen.queryByRole("heading")).toBeNull();
  });
  it("Grade fichas responde pela largura e Grade fichas-longas ocupa uma coluna", () => {
    const { container, rerender } = render(<Grade colunas="fichas">x</Grade>);
    expect(container.firstChild).toHaveClass(
      "grid-cols-[repeat(auto-fit,minmax(min(100%,28rem),1fr))]",
      "items-stretch",
    );
    rerender(<Grade colunas="fichas-longas">x</Grade>);
    expect(container.firstChild).toHaveClass("grid-cols-1");
  });
  it("Secao em subseção vira região com h3 ligada ao título", () => {
    render(
      <Secao id="grupo-teste" rotulo="Preços e câmbio" subsecao>
        conteúdo
      </Secao>,
    );
    const regiao = screen.getByRole("region", { name: "Preços e câmbio" });
    expect(regiao).toHaveAttribute("id", "grupo-teste");
    expect(within(regiao).getByRole("heading", { level: 3, name: "Preços e câmbio" })).toBeInTheDocument();
  });
  it("AtualizacaoDosDados separa período, coleta e preparação, com datas em Brasília", () => {
    render(
      <AtualizacaoDosDados
        atualizacao={{
          periodo_de_referencia_ate: 2023,
          ultima_coleta: "2026-12-02T02:41:39Z",
          processado_em: "2026-12-02T23:34:47Z",
        }}
      />,
    );
    const bloco = document.querySelector("[data-atualizacao]") as HTMLElement;
    expect(bloco).toHaveTextContent("Período dos dados de produçãoaté 2023");
    expect(bloco).toHaveTextContent("Última coleta nas fontes01/12/2026");
    expect(bloco).toHaveTextContent("Dados preparados para o app em02/12/2026");
  });
  it("AtualizacaoDosDados diz quando uma data não foi registrada", () => {
    render(
      <AtualizacaoDosDados
        atualizacao={{ periodo_de_referencia_ate: null, ultima_coleta: null, processado_em: null }}
      />,
    );
    const bloco = document.querySelector("[data-atualizacao]") as HTMLElement;
    expect(bloco).toHaveTextContent("não informado");
    expect(bloco).toHaveTextContent("não registrada");
    expect(bloco).toHaveTextContent("não registrado");
  });
  it("ListaDescricao liga cada rótulo ao valor", () => {
    render(<ListaDescricao itens={[{ rotulo: "Unidade", valor: "t/ha" }]} />);
    expect(screen.getByText("Unidade").tagName).toBe("DT");
    expect(screen.getByText("t/ha").tagName).toBe("DD");
  });
});
describe("componentes da metodologia", () => {
  const [pam, yahoo, cepea] = METODOLOGIA.fontes;
  const produtividade = METODOLOGIA.indicadores.find((item) => item.id === "produtividade_ponderada");
  const reais = METODOLOGIA.indicadores.find((item) => item.id === "acucar_em_reais");
  it("FichaFonte mostra uso, licença, data e nota", () => {
    if (pam === undefined || yahoo === undefined || cepea === undefined) throw new Error("fixture");
    render(
      <>
        <FichaFonte fonte={pam} />
        <FichaFonte fonte={yahoo} />
        <FichaFonte fonte={cepea} />
      </>,
    );
    const fichaPam = document.querySelector("[data-fonte='ibge_pam_1612']") as HTMLElement;
    expect(fichaPam).toHaveTextContent("Usada no app");
    expect(fichaPam).toHaveTextContent("Dado até2023");
    expect(fichaPam).toHaveTextContent("Produção até 2023.");
    const fichaYahoo = document.querySelector("[data-fonte='yahoo']") as HTMLElement;
    expect(fichaYahoo).toHaveTextContent("Fonte não oficial");
    expect(fichaYahoo).toHaveTextContent("Dado até30/11/2026");
    expect(fichaYahoo).toHaveTextContent("Coletado em01/12/2026");
    const fichaCepea = document.querySelector("[data-fonte='cepea_esalq']") as HTMLElement;
    expect(fichaCepea).toHaveTextContent("Não usada no app");
    expect(fichaCepea).toHaveTextContent("Creative Commons Atribuição-NãoComercial (CC BY-NC).");
    expect(within(fichaCepea).getByRole("link", { name: "Abrir o site" })).toHaveAttribute("rel", "noreferrer");
  });
  it("FichaFonte sem licença manda ver o site da fonte", () => {
    if (pam === undefined) throw new Error("fixture");
    render(<FichaFonte fonte={{ ...pam, licenca: null, nota: null }} />);
    expect(screen.getByText(/Veja os termos de uso no site da fonte/)).toBeInTheDocument();
  });
  it("CartaoLimitacao lista título e texto, sem referências internas", () => {
    const limitacao = METODOLOGIA.limitacoes[0];
    if (limitacao === undefined) throw new Error("fixture");
    render(<CartaoLimitacao limitacao={limitacao} />);
    expect(screen.getByRole("heading", { level: 3, name: limitacao.titulo })).toBeInTheDocument();
    expect(screen.getByText(limitacao.texto)).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent("ADR");
  });
  it("FichaIndicador tem âncora, fórmula, ausência e limitações; sem níveis omite a linha", () => {
    if (produtividade === undefined || reais === undefined) throw new Error("fixture");
    render(
      <>
        <FichaIndicador indicador={produtividade} nomeDaFonte="IBGE, Produção Agrícola Municipal (PAM)" />
        <FichaIndicador indicador={reais} nomeDaFonte="Yahoo Finance" />
      </>,
    );
    const ficha = document.getElementById("produtividade_ponderada") as HTMLElement;
    expect(ficha).toHaveTextContent("soma da cana produzida (t) ÷ soma da área colhida (ha)");
    expect(ficha).toHaveTextContent("IBGE, Produção Agrícola Municipal (PAM), até 2023");
    expect(ficha).toHaveTextContent("UF, microrregião, município");
    expect(ficha).toHaveTextContent("Maior é melhor");
    const outra = document.getElementById("acucar_em_reais") as HTMLElement;
    expect(within(outra).queryByText("Onde existe")).toBeNull();
    expect(outra).toHaveTextContent("Yahoo Finance");
    expect(outra).not.toHaveTextContent("até");
  });
  it("FichaParametro marca a premissa não confirmada", () => {
    const parametro = METODOLOGIA.parametros[0];
    if (parametro === undefined) throw new Error("fixture");
    render(<FichaParametro parametro={parametro} />);
    expect(screen.getByText("Premissa, não confirmada")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: "Fator de ATR do açúcar" })).toBeInTheDocument();
  });
  it("SumarioMetodologia e IndiceIndicadores apontam para as âncoras", async () => {
    comRouter(
      <>
        <SumarioMetodologia />
        <IndiceIndicadores indicadores={METODOLOGIA.indicadores} />
      </>,
    );
    const sumario = await screen.findByRole("navigation", { name: "Sumário da metodologia" });
    expect(within(sumario).getByRole("link", { name: "Limitações" })).toHaveAttribute("href", "/metodologia#limitacoes");
    const indice = screen.getByRole("navigation", { name: "Índice de indicadores" });
    expect(within(indice).getByRole("link", { name: "Açúcar em reais por tonelada" })).toHaveAttribute("href", "/metodologia#acucar_em_reais");
  });
  it("DefinicoesDaTela liga cada indicador da rota à sua definição e inclui fontes e limitações", async () => {
    comRouter(<DefinicoesDaTela rota="mercado" />);
    const regiao = await screen.findByRole("region", { name: "Definições dos indicadores desta tela" });
    const links = within(regiao).getAllByRole("link");
    expect(links).toHaveLength(INDICADORES_POR_ROTA.mercado.length + 2);
    expect(within(regiao).getByRole("link", { name: "Posição líquida dos fundos no açúcar" })).toHaveAttribute("href", "/metodologia#posicao_liquida_cot");
    expect(within(regiao).getByRole("link", { name: "Fontes e licenças" })).toHaveAttribute("href", "/metodologia#fontes");
    expect(within(regiao).getByRole("link", { name: "Limitações" })).toHaveAttribute("href", "/metodologia#limitacoes");
  });
});

const quadrado = (x: number) => ({
  type: "Polygon",
  coordinates: [[[x, 0], [x, 1], [x + 1, 1], [x + 1, 0], [x, 0]]],
});
describe("LegendaGrafico e Pilha", () => {
  it("LegendaGrafico lista amostras escondidas da leitura com o rótulo em texto", () => {
    const { container } = render(
      <LegendaGrafico
        titulo="Legenda"
        itens={[
          { id: "a", tom: "rampa1", rotulo: "menos de 40" },
          { id: "b", tom: "ausente", rotulo: "sem informação" },
        ]}
      />,
    );
    expect(screen.getByText("Legenda")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(container.querySelector(".bg-rampa-1")).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelector(".hachura-ausente")).toBeInTheDocument();
  });
  it("Pilha empilha os filhos e não aceita className", () => {
    const { container } = render(<Pilha><p>um</p><p>dois</p></Pilha>);
    expect(container.firstElementChild).toHaveClass("flex-col");
    expectTypeOf<ComponentProps<typeof Pilha>>().not.toHaveProperty("className");
  });
});
describe("VerMais", () => {
  it("nasce fechado, não monta o conteúdo e avisa na primeira abertura", () => {
    const aoAbrir = vi.fn();
    const { container } = render(
      <VerMais titulo="Ver mais" descricao="Detalhe" aoAbrir={aoAbrir}>
        <p>conteúdo</p>
      </VerMais>,
    );
    const detalhes = container.querySelector("details") as HTMLDetailsElement;
    expect(detalhes.open).toBe(false);
    expect(screen.queryByText("conteúdo")).toBeNull();
    expect(detalhes.querySelector("summary")).toHaveTextContent("Ver mais");
    detalhes.open = true;
    fireEvent(detalhes, new Event("toggle"));
    expect(screen.getByText("conteúdo")).toBeInTheDocument();
    expect(aoAbrir).toHaveBeenCalledTimes(1);
  });
  it("não aceita className nem style", () => {
    expectTypeOf<ComponentProps<typeof VerMais>>().not.toHaveProperty("className");
    expectTypeOf<ComponentProps<typeof VerMais>>().not.toHaveProperty("style");
  });
});
describe("GraficoMapa", () => {
  const areas = [
    { id: "uf:25", rotulo: "Paraíba", rotuloNoMapa: "PB", valor: 64.7, texto: "64,70 t/ha", geometria: quadrado(0), destaque: true },
    { id: "uf:35", rotulo: "São Paulo", valor: 85, texto: "85,00 t/ha", geometria: quadrado(1.2) },
    { id: "uf:12", rotulo: "Acre", valor: null, texto: "sem informação", geometria: quadrado(2.4) },
  ];
  const base = {
    titulo: "Onde a Paraíba está no mapa?",
    alt: "Mapa por UF",
    unidade: "Produtividade (t/ha)",
    colunaRotulo: "UF",
    areas,
    cortes: [40, 50, 60, 70, 80],
    tituloLegenda: "Produtividade (t/ha)",
    rotuloSemProducao: "sem produção de cana",
    rotuloAusente: "sem informação",
  };
  it("pinta cada área pela classe da rampa e o ausente com hachura, nunca como zero", () => {
    const { container } = render(<GraficoMapa {...base} />);
    const svg = container.querySelector("svg");
    expect(svg?.querySelector('g[fill="var(--color-rampa-4)"] path')).toBeInTheDocument();
    expect(svg?.querySelector('g[fill="var(--color-rampa-6)"] path')).toBeInTheDocument();
    expect(svg?.querySelector('g[fill="url(#hachura-ausente)"] path')).toBeInTheDocument();
    expect(svg?.querySelector('g[fill="var(--color-rampa-1)"]')).toBeNull();
    expect(svg).toHaveTextContent("PB");
  });
  it("sem produção ganha o cinza claro e sem informação segue com a hachura", () => {
    const comZero = [
      ...areas,
      { id: "uf:99", rotulo: "Zerada", valor: null, texto: "sem produção de cana", geometria: quadrado(3.6), semProducao: true },
    ];
    const { container } = render(<GraficoMapa {...base} areas={comZero} />);
    const svg = container.querySelector("svg");
    expect(svg?.querySelectorAll('g[fill="var(--color-sem-producao)"] path')).toHaveLength(1);
    expect(svg?.querySelectorAll('g[fill="url(#hachura-ausente)"] path')).toHaveLength(1);
    expect(container.querySelector(".bg-sem-producao")).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelector(".hachura-ausente")).toBeInTheDocument();
    expect(screen.getByRole("row", { name: /Zerada/ })).toHaveTextContent("sem produção de cana");
  });
  it("mostra a legenda com as seis classes e o ausente", () => {
    render(<GraficoMapa {...base} />);
    for (const rotulo of ["menos de 40", "40 a 50", "70 a 80", "80 ou mais", "sem produção de cana", "sem informação"]) {
      expect(screen.getByText(rotulo, { selector: "li" })).toBeInTheDocument();
    }
  });
  it("a tabela equivalente traz um botão por UF que seleciona o território", () => {
    const aoSelecionar = vi.fn();
    render(<GraficoMapa {...base} aoSelecionar={aoSelecionar} />);
    expect(screen.getByRole("row", { name: /Acre/ })).toHaveTextContent("sem informação");
    fireEvent.click(screen.getByRole("button", { name: "Abrir Paraíba" }));
    expect(aoSelecionar).toHaveBeenCalledWith("uf:25");
  });
  it("clicar na área do mapa seleciona o território", () => {
    const aoSelecionar = vi.fn();
    const { container } = render(<GraficoMapa {...base} aoSelecionar={aoSelecionar} />);
    const caminhos = container.querySelectorAll(".areas-clicaveis path");
    expect(caminhos).toHaveLength(3);
    fireEvent.click(caminhos[1] as Element);
    expect(aoSelecionar).toHaveBeenCalledWith("uf:35");
  });
});
describe("GraficoSlope", () => {
  const linhas = linhasDePosicao([
    { id: "a", rotulo: "AA", nome: "Alfa", inicio: 50, fim: 70 },
    { id: "b", rotulo: "BB", nome: "Beta", inicio: 60, fim: 55 },
    { id: "c", rotulo: "CC", nome: "Gama", inicio: null, fim: 40 },
  ]);
  const base = {
    titulo: "Quem ganhou ou perdeu posição desde 2013?",
    alt: "Inclinação entre 2013 e 2023",
    anoInicial: 2013,
    anoFinal: 2023,
    linhas,
    destaque: "a",
    formatarValor: (valor: number) => valor.toFixed(1).replace(".", ","),
  };
  it("desenha uma linha por UF com os dois anos e rótulos de posição", () => {
    const { container } = render(<GraficoSlope {...base} />);
    const svg = container.querySelector("svg");
    expect(svg).toHaveTextContent("2013");
    expect(svg).toHaveTextContent("2023");
    expect(svg).toHaveTextContent("2º AA");
    expect(svg).toHaveTextContent("1º AA");
    expect(svg?.querySelectorAll("g[aria-label=\"link\"] path")).toHaveLength(2);
    expect(screen.getByText("ganhou posição", { selector: "li" })).toBeInTheDocument();
  });
  it("a tabela diz quem ganhou, perdeu e quem ficou sem comparação, sem virar zero", () => {
    render(<GraficoSlope {...base} />);
    expect(screen.getByRole("row", { name: /Alfa/ })).toHaveTextContent("ganhou posição");
    expect(screen.getByRole("row", { name: /Beta/ })).toHaveTextContent("perdeu posição");
    const gama = screen.getByRole("row", { name: /Gama/ });
    expect(gama).toHaveTextContent("sem informação");
    expect(gama).toHaveTextContent("sem comparação");
  });
});
describe("GraficoMultiplos", () => {
  const pontos = [2003, 2013, 2023].map((ano, i) => ({ ano, valor: 50 + i * 5 }));
  const paineis = [
    { id: "m1", rotulo: "Sapé", classe: "sobe" as const, pontos },
    { id: "m2", rotulo: "Patos", classe: "estavel" as const, pontos: [{ ano: 2013, valor: 40 }, { ano: 2023, valor: null }] },
  ];
  const base = {
    titulo: "Quais microrregiões ganham ou perdem de forma consistente?",
    alt: "Quadros pequenos",
    unidade: "t/ha",
    paineis,
    referencia: { rotulo: "Paraíba", pontos },
    anoInicial: 2003,
    anoFinal: 2023,
    anoMarco: 2013,
    janela: 10,
    formatarValor: (valor: number) => `${valor} t/ha`,
  };
  it("escreve nome e tendência em palavras em cada quadro", () => {
    const { container } = render(<GraficoMultiplos {...base} />);
    const svg = container.querySelector("svg");
    expect(svg).toHaveTextContent("Sapé");
    expect(svg).toHaveTextContent("▲ sobe");
    expect(svg).toHaveTextContent("■ estável");
  });
  it("a tabela traz os valores de dois anos e marca o ausente como sem informação", () => {
    const aoSelecionar = vi.fn();
    render(<GraficoMultiplos {...base} aoSelecionar={aoSelecionar} />);
    expect(screen.getByRole("row", { name: /Sapé/ })).toHaveTextContent("60 t/ha");
    expect(screen.getByRole("row", { name: /Patos/ })).toHaveTextContent("sem informação");
    fireEvent.click(screen.getByRole("button", { name: "Abrir Patos" }));
    expect(aoSelecionar).toHaveBeenCalledWith("m2");
  });
});
describe("GraficoMultiplos com leitura da tendência", () => {
  const pontos = [2003, 2013, 2023].map((ano, i) => ({ ano, valor: 50 + i * 5 }));
  it("a tabela mostra a variação por ano, a margem e o aviso, ou sem estimativa", () => {
    render(
      <GraficoMultiplos
        titulo="Quais microrregiões ganham ou perdem de forma consistente?"
        alt="Quadros pequenos"
        unidade="t/ha"
        paineis={[
          { id: "m1", rotulo: "Sapé", classe: "sobe", leitura: "0,8 t/ha por ano (de 0,2 a 1,4 t/ha)", aviso: "Depende de poucos anos.", pontos },
          { id: "m2", rotulo: "Patos", classe: "indefinida", pontos },
        ]}
        referencia={{ rotulo: "Paraíba", pontos }}
        anoInicial={2003}
        anoFinal={2023}
        anoMarco={2013}
        janela={10}
        formatarValor={(valor) => `${valor} t/ha`}
      />,
    );
    expect(screen.getByRole("columnheader", { name: "Variação por ano e margem de incerteza" })).toBeInTheDocument();
    expect(screen.getByRole("row", { name: /Sapé/ })).toHaveTextContent("0,8 t/ha por ano (de 0,2 a 1,4 t/ha). Depende de poucos anos.");
    expect(screen.getByRole("row", { name: /Patos/ })).toHaveTextContent("sem estimativa");
  });
});
describe("GraficoDispersao", () => {
  const pontos = [
    { id: "a", rotulo: "2022/23", x: 1000, y: 20, destacar: true },
    { id: "b", rotulo: "2023/24", x: 2400, y: 28, destacar: true },
    { id: "c", rotulo: "2020/21", x: 1700, y: 17 },
  ];
  const faixa = [1000, 2400].map((x) => ({ x, central: 22, inferior: 18, superior: 26 }));
  const base = {
    titulo: "A fatia de açúcar sobe quando o preço sobe?",
    alt: "Pontos por safra",
    rotuloX: "Preço (R$/t)",
    rotuloY: "Açúcar no ATR (%)",
    colunaRotulo: "Safra",
    pontos,
    formatarX: (valor: number) => `R$ ${valor}`,
    formatarY: (valor: number) => `${valor} %`,
  };
  it("desenha pontos, reta e faixa, com rótulo só nos destacados", () => {
    const { container } = render(<GraficoDispersao {...base} faixa={faixa} />);
    const svg = container.querySelector("svg");
    expect(svg?.querySelectorAll("circle").length).toBeGreaterThanOrEqual(3);
    expect(svg).toHaveTextContent("2022/23");
    expect(svg).toHaveTextContent("2023/24");
    expect(svg).not.toHaveTextContent("2020/21");
    expect(container.querySelector('[fill-opacity="0.22"] path')).not.toBeNull();
    expect(screen.getByText(/Linha tracejada: a reta que melhor resume os pontos/)).toBeInTheDocument();
  });
  it("tem pergunta como título, texto alternativo, fonte e tabela com todas as safras", () => {
    render(<GraficoDispersao {...base} fonteTexto="Fonte: Conab." />);
    expect(screen.getByRole("heading", { level: 2, name: base.titulo })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Pontos por safra" })).toBeInTheDocument();
    expect(screen.getByText("Fonte: Conab.")).toBeInTheDocument();
    expect(screen.getByText("Ver como tabela")).toBeInTheDocument();
    expect(screen.getByRole("row", { name: /2020\/21/ })).toHaveTextContent("R$ 1700");
    expect(screen.getAllByRole("row")).toHaveLength(4);
    expect(screen.queryByText(/Linha tracejada/)).toBeNull();
  });
});
describe("InterpretacaoModelo", () => {
  it("separa o que diz do que não diz, em duas seções nomeadas", () => {
    render(
      <InterpretacaoModelo
        diz={["Não encontramos relação clara."]}
        naoDiz={["Não é previsão.", "Não indica o mix."]}
        avisos={["Um ano atípico pesa."]}
      />,
    );
    const diz = screen.getByRole("region", { name: "O que isto diz" });
    const naoDiz = screen.getByRole("region", { name: "O que isto não diz" });
    expect(diz).toHaveTextContent("Não encontramos relação clara.");
    expect(diz).toHaveTextContent("Um ano atípico pesa.");
    expect(within(naoDiz).getAllByRole("listitem")).toHaveLength(2);
  });
  it("usa ids próprios quando há dois blocos na mesma tela", () => {
    render(
      <>
        <InterpretacaoModelo diz={["a"]} naoDiz={["b"]} />
        <InterpretacaoModelo diz={["c"]} naoDiz={["d"]} />
      </>,
    );
    expect(screen.getAllByRole("region", { name: "O que isto diz" })).toHaveLength(2);
  });
  it("sem ressalvas, diz que não há outras", () => {
    render(<InterpretacaoModelo diz={["a"]} naoDiz={[]} />);
    expect(screen.getByText("Sem ressalvas além das já informadas.")).toBeInTheDocument();
  });
});
