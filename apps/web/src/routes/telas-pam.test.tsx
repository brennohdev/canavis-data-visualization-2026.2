import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { criarRouter } from "@/router";
import { respostaDeApi } from "@/test/api-falsa";
import { abrirVerMais } from "@/test/ver-mais";
function renderizar(url: string) {
  const router = criarRouter(createMemoryHistory({ initialEntries: [url] }));
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return router;
}
beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn(respostaDeApi));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
function linhasDaTabela(nome: RegExp) {
  const figura = screen.getByRole("heading", { level: 2, name: nome }).closest("figure");
  if (figura === null) throw new Error("gráfico sem figure");
  return within(figura);
}
describe("Panorama", () => {
  it("mostra produtividade e diferença em t/ha contra a mesma referência nacional", async () => {
    renderizar("/");
    await screen.findByRole("heading", {
      level: 2,
      name: "Qual é a produtividade de cada UF em relação à média nacional?",
    });
    const grafico = linhasDaTabela(/Qual é a produtividade/);
    expect(grafico.getByRole("row", { name: /Distrito Federal/ })).toHaveTextContent(
      "85,00 t/ha; 7,10 t/ha acima da média nacional ponderada",
    );
    expect(grafico.getByRole("row", { name: /Goiás/ })).toHaveTextContent(
      "83,41 t/ha; 5,51 t/ha acima da média nacional ponderada",
    );
    expect(grafico.getByRole("row", { name: /São Paulo/ })).toHaveTextContent(
      "80,07 t/ha; 2,17 t/ha acima da média nacional ponderada",
    );
    expect(grafico.getByRole("row", { name: /Paraíba/ })).toHaveTextContent(
      "64,69 t/ha; 13,21 t/ha abaixo da média nacional ponderada",
    );
    expect(grafico.getAllByRole("columnheader")).toHaveLength(2);
    expect(grafico.getByText("Cor das barras")).toBeInTheDocument();
    expect(grafico.getByText("acima da média nacional ponderada")).toBeInTheDocument();
    expect(grafico.getByText("abaixo da média nacional ponderada")).toBeInTheDocument();
    const imagem = grafico.getByRole("img", { name: /Barras horizontais/ });
    expect(imagem).toHaveTextContent("0 t/ha");
    expect(imagem).toHaveTextContent("Média nacional ponderada: 77,90 t/ha");
    expect(screen.getByText(/Produção:/)).toHaveTextContent("Produção: 7.066.802 t");
    expect(screen.getByText(/Área colhida:/)).toHaveTextContent("Área colhida: 109.237 ha");
    fireEvent.change(screen.getByLabelText("Referência"), { target: { value: "participacao" } });
    expect(
      await screen.findByRole("heading", {
        level: 2,
        name: "Qual é a produtividade de cada UF em relação à média nacional?",
      }),
    ).toBeInTheDocument();
    expect(linhasDaTabela(/Qual é a produtividade/).getByRole("row", { name: /São Paulo/ })).toHaveTextContent(
      "80,07 t/ha; 2,17 t/ha acima da média nacional ponderada",
    );
  });
  it("usa a variante tipográfica global no texto dinâmico do Panorama", async () => {
    renderizar("/");
    await waitFor(() => {
      const texto = document.querySelector(".leitura p");
      expect(texto).toHaveClass("text-lg", "leading-relaxed", "font-normal");
      expect(texto).not.toHaveClass("font-serif");
    });
  });
  it("UF sem valor na medida aparece como sem informação, não como zero", async () => {
    renderizar("/");
    await screen.findByRole("heading", { level: 2, name: /Qual é a produtividade/ });
    const acre = linhasDaTabela(/Qual é a produtividade/).getByRole("row", { name: /Acre/ });
    expect(acre).toHaveTextContent("sem informação");
    expect(acre).not.toHaveTextContent("0,00");
  });
  it("tier mostra só as UFs do porte e não inclui a Paraíba à força", async () => {
    renderizar("/?tier=grande");
    await screen.findByRole("heading", { level: 2, name: /Qual é a produtividade/ });
    const tabela = linhasDaTabela(/Qual é a produtividade/);
    expect(tabela.getByRole("row", { name: /São Paulo/ })).toBeInTheDocument();
    expect(tabela.queryByRole("row", { name: /Paraíba/ })).toBeNull();
    expect(tabela.queryByRole("row", { name: /Pará\b/ })).toBeNull();
    expect(screen.getByText(/A Paraíba não pertence ao porte selecionado/)).toBeInTheDocument();
  });
  it("ind=participacao muda a tabela de pares e mantém o gráfico de produtividade", async () => {
    renderizar("/?ind=participacao");
    expect(
      await screen.findByRole("heading", {
        level: 2,
        name: "Qual é a produtividade de cada UF em relação à média nacional?",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Pares do mesmo porte: participação na produção",
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("table", { name: /UFs de médio porte em 2023/ })).toHaveTextContent(
      "0,90 %",
    );
  });
  it("ind=mix troca a tabela de pares por um aviso com link", async () => {
    renderizar("/?ind=mix");
    expect(await screen.findByText(/O mix de açúcar e etanol é medido por UF/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver o mix da Paraíba" })).toBeInTheDocument();
  });
  it("a tabela de pares mostra o grupo ao lado e destaca a Paraíba", async () => {
    renderizar("/");
    const tabela = await screen.findByRole("table", { name: /UFs de médio porte em 2023/ });
    expect(within(tabela).getByRole("row", { name: /Paraíba/ })).toHaveAttribute("aria-current", "true");
    expect(within(tabela).getAllByText("médio porte").length).toBeGreaterThan(1);
  });
  it("clique em UF leva a /uf/:sigla mantendo ano, ref e janela", async () => {
    const router = renderizar("/?ano=2021&ref=selecao&janela=5");
    await screen.findByRole("heading", { level: 2, name: /Qual é a produtividade/ });
    fireEvent.click(
      linhasDaTabela(/Qual é a produtividade/).getByRole("button", { name: "Abrir São Paulo" }),
    );
    await waitFor(() => expect(router.history.location.pathname).toBe("/uf/SP"));
    expect(router.history.location.search).toBe("?ano=2021&janela=5&ref=selecao");
  });
});
describe("Detalhe da UF", () => {
  it("a janela escolhida decide a linha do gráfico de inclinação", async () => {
    renderizar("/uf/PB?janela=5");
    await abrirVerMais(/Tendência recente da Paraíba/);
    expect(
      await screen.findByRole("heading", { level: 2, name: /últimos 5 anos/ }),
    ).toBeInTheDocument();
  });
  it("ranking de microrregiões mantém a ordem da API e leva à microrregião", async () => {
    const router = renderizar("/uf/PB?ano=2021");
    await abrirVerMais(/Microrregiões em barras/);
    await screen.findByRole("heading", { level: 2, name: /maior produtividade/ });
    fireEvent.click(linhasDaTabela(/maior produtividade/).getByRole("button", { name: "Abrir Sapé" }));
    await waitFor(() => expect(router.history.location.pathname).toBe("/microrregiao/25021"));
    expect(router.history.location.search).toBe("?ano=2021");
  });
  it("o gráfico de ganho e perda deixa de fora micro sem valor nos dois anos", async () => {
    renderizar("/uf/PB");
    await abrirVerMais(/Microrregiões em barras/);
    await screen.findByRole("heading", { level: 2, name: /ganharam ou perderam/ });
    const tabela = linhasDaTabela(/ganharam ou perderam/);
    expect(tabela.getByRole("row", { name: /Sapé/ })).toBeInTheDocument();
    expect(tabela.queryByRole("row", { name: /Umbuzeiro/ })).toBeNull();
  });
});
describe("Microrregião, municípios e município", () => {
  it("microrregião com poucos produtores avisa base pequena e não monta ranking", async () => {
    renderizar("/microrregiao/25021");
    expect(await screen.findByText(/Base pequena: só 3 municípios produzem cana/)).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 2, name: /Quais municípios concentram/ })).toBeNull();
    expect(screen.getByRole("heading", { level: 2, name: /acompanha a da Paraíba/ })).toBeInTheDocument();
  });
  it("/municipios afirma quantos produzem, ordena por área e avisa sobre produtividade", async () => {
    renderizar("/municipios");
    expect(
      await screen.findByRole("heading", { level: 1, name: "25 de 25 municípios produzem cana na Paraíba em 2023" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Ordem")).toHaveValue("area");
    expect(screen.getByText(/use a área para comparar municípios/)).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: /Produtividade \(t\/ha\), informativa/ })).toBeInTheDocument();
    expect(screen.queryByText(/fornecedores/i)).toBeNull();
  });
  it("/municipios filtra pela microrregião da URL", async () => {
    renderizar("/municipios?micro=25021");
    expect(
      await screen.findByRole("heading", { level: 1, name: /na microrregião de Sapé/ }),
    ).toBeInTheDocument();
    expect(vi.mocked(fetch)).toHaveBeenCalledWith(expect.stringContaining("micro=25021"));
    expect(screen.getByRole("button", { name: "Ver a Paraíba inteira" })).toBeInTheDocument();
  });
  it("/municipio mostra a área como medida e a produtividade como informativa", async () => {
    renderizar("/municipio/2507507");
    expect(
      await screen.findByRole("heading", { level: 2, name: /A área de cana neste município/ }),
    ).toBeInTheDocument();
    expect(screen.getByText("Produtividade (informativa)")).toBeInTheDocument();
    expect(screen.getByText(/não serve para ranquear municípios/)).toBeInTheDocument();
  });
});
