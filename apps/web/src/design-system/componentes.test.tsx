import { RouterProvider, createMemoryHistory, createRootRoute, createRouter } from "@tanstack/react-router";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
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
import { PainelLeitura } from "@/components/dados/painel-leitura";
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
  it("nível 1 é h1 em 28 px", () => {
    render(<Titulo nivel={1}>Título</Titulo>);
    const titulo = screen.getByRole("heading", { level: 1 });
    expect(titulo).toHaveClass("text-(length:--text-xl)", "font-semibold");
  });

  it("nível 2 é h2 secundário", () => {
    render(<Titulo nivel={2}>Subtítulo</Titulo>);
    const titulo = screen.getByRole("heading", { level: 2 });
    expect(titulo).toHaveClass("text-sm", "text-texto-secundario", "font-semibold");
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
    expect(await screen.findByRole("link", { name: "voltar" })).toHaveClass("text-sm");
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
    expect(screen.getByRole("heading", { level: 2, name: "Legenda de teste" })).toBeInTheDocument();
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
    expect(container.querySelector("[data-kpi]")).toHaveTextContent("55,7 t/ha");
    expect(container.querySelector(".num")).toHaveTextContent("5.630.113 t");
    expect(screen.getByText("Produtividade")).toHaveClass("text-texto-secundario");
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
      "rounded-(--radius-card)",
      "shadow-(--shadow-card)",
    );
  });

  it("Pagina é o landmark main", () => {
    render(<Pagina>x</Pagina>);
    expect(screen.getByRole("main")).toHaveClass("max-w-3xl");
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
    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível carregar estes dados.");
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
    expectTypeOf<ComponentProps<typeof Botao>>().not.toHaveProperty("className");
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
    render(<CampoNumero rotulo="Meta" valor={undefined} min={1} max={200} onChange={aoMudar} />);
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
    expect(aviso).toHaveTextContent("Ajustamos o parâmetro ano para o padrão (2023).");
    expect(aviso).toHaveTextContent("Ajustamos o parâmetro meta para o padrão (sem filtro).");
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
    fireEvent.click(screen.getByRole("button", { name: "voltar ao realizado" }));
    expect(voltar).toHaveBeenCalledTimes(1);
  });
});
describe("EstadoDaVisao", () => {
  it("lista os parâmetros da rota em português", () => {
    render(<EstadoDaVisao rota="uf" busca={{ ano: 2021, ref: "selecao", janela: 10, meta: 65 }} />);
    expect(screen.getByText("Estado da visão")).toBeInTheDocument();
    expect(screen.getByText("Referência").nextElementSibling).toHaveTextContent("Seleção");
    expect(screen.getByText("Ano").nextElementSibling).toHaveTextContent("2021");
    expect(screen.getByText("Meta").nextElementSibling).toHaveTextContent("65 t/ha");
    expect(screen.getByText("Tier").nextElementSibling).toHaveTextContent("sem filtro");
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
    expect(within(tabela).getAllByRole("columnheader").map((c) => c.textContent)).toEqual([
      "Município",
      "Área colhida (ha)",
      "Participação",
      "Situação",
    ]);
    const alfa = screen.getByRole("row", { name: /Alfa/ });
    expect(alfa).toHaveTextContent("1.500");
    expect(alfa).toHaveTextContent("1,50 %");
    const beta = screen.getByRole("row", { name: /Beta/ });
    expect(beta).toHaveTextContent("dado ausente");
    expect(beta).toHaveTextContent("Dado suprimido");
  });
});
