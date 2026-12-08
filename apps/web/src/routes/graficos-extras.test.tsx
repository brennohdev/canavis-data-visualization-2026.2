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

async function grafico(nome: RegExp) {
  const titulo = await screen.findByRole("heading", { level: 2, name: nome });
  const figura = titulo.closest("figure");
  if (figura === null) throw new Error("gráfico sem figure");
  return { figura, ...within(figura) };
}

describe("Mapa do Panorama", () => {
  it("responde à pergunta escrita, pinta pela rampa e lista o ausente sem virar zero", async () => {
    renderizar("/");
    const mapa = await grafico(/Onde a Paraíba está no mapa\?/);
    await waitFor(() => expect(mapa.figura.querySelector("svg path")).not.toBeNull());
    expect(mapa.getByRole("img", { name: /Mapa do Brasil por UF/ })).toBeInTheDocument();
    expect(mapa.getByText(/Fonte: IBGE, Produção Agrícola Municipal/)).toBeInTheDocument();
    expect(mapa.getByText(/Malhas Territoriais/)).toBeInTheDocument();
    expect(mapa.getByText("Ver como tabela")).toBeInTheDocument();
    expect(mapa.getByRole("row", { name: /Paraíba/ })).toHaveTextContent("64,69 t/ha");
    expect(mapa.getAllByText("sem informação").length).toBeGreaterThan(0);
    expect(mapa.getByText("sem produção de cana")).toBeInTheDocument();
  });

  it("clicar na UF do mapa leva a /uf/:sigla mantendo o ano", async () => {
    const router = renderizar("/?ano=2021");
    const mapa = await grafico(/Onde a Paraíba está no mapa\?/);
    await waitFor(() => expect(mapa.figura.querySelectorAll(".areas-clicaveis path")).toHaveLength(7));
    fireEvent.click(mapa.figura.querySelectorAll(".areas-clicaveis path")[2] as Element);
    await waitFor(() => expect(router.history.location.pathname).toBe("/uf/SP"));
    expect(router.history.location.search).toBe("?ano=2021");
  });

  it("o botão da tabela equivalente é a alternativa por teclado", async () => {
    const router = renderizar("/");
    const mapa = await grafico(/Onde a Paraíba está no mapa\?/);
    fireEvent.click(await mapa.findByRole("button", { name: "Abrir São Paulo" }));
    await waitFor(() => expect(router.history.location.pathname).toBe("/uf/SP"));
  });
});

describe("Mapa, inclinação e quadros na Paraíba", () => {
  it("mapa das microrregiões usa o mesmo desenho, com a pergunta própria", async () => {
    const router = renderizar("/uf/PB?ano=2021");
    const mapa = await grafico(/microrregiões mais produtivas/);
    expect(mapa.getByRole("row", { name: /Sapé/ })).toHaveTextContent("64,87 t/ha");
    expect(mapa.getByRole("row", { name: /Esperança/ })).toHaveTextContent("sem produção de cana");
    expect(mapa.getByRole("row", { name: /Umbuzeiro/ })).toHaveTextContent("sem informação");
    expect(mapa.getByText("sem produção de cana", { selector: "li" })).toBeInTheDocument();
    expect(mapa.getByText("sem informação", { selector: "li" })).toBeInTheDocument();
    expect(mapa.figura.querySelector('g[fill="var(--color-sem-producao)"] path')).not.toBeNull();
    expect(mapa.figura.querySelector('g[fill="url(#hachura-ausente)"] path')).not.toBeNull();
    fireEvent.click(mapa.getByRole("button", { name: "Abrir Sapé" }));
    await waitFor(() => expect(router.history.location.pathname).toBe("/microrregiao/25021"));
    expect(router.history.location.search).toBe("?ano=2021");
  });

  it("o gráfico de inclinação compara 2013 com o ano e chama 2013 de divisão exploratória", async () => {
    renderizar("/uf/PB");
    const slope = await grafico(/Quem ganhou ou perdeu posição desde 2013\?/);
    expect(slope.getByText(/2013 é só uma divisão exploratória/)).toBeInTheDocument();
    expect(slope.getByRole("row", { name: /Paraíba/ })).toHaveTextContent("manteve a posição");
    expect(slope.getByRole("columnheader", { name: "Produtividade em 2013" })).toBeInTheDocument();
    expect(slope.getByRole("columnheader", { name: "Produtividade em 2023" })).toBeInTheDocument();
    expect(slope.getByRole("row", { name: /Pará/ })).toBeInTheDocument();
    expect(slope.queryByRole("row", { name: /São Paulo/ })).toBeNull();
    expect(slope.getByRole("img", { name: /Paraíba (foi da|não tem)/ })).toBeInTheDocument();
  });

  it("antes do fim da primeira fase pede um ano depois de 2013", async () => {
    renderizar("/uf/PB?ano=2013");
    expect(await screen.findByText(/Escolha um ano depois de 2013/)).toBeInTheDocument();
  });

  it("os quadros pequenos usam a janela e levam à microrregião", async () => {
    const router = renderizar("/uf/PB?janela=5");
    await abrirVerMais(/Microrregiões em quadros pequenos/);
    const quadros = await grafico(/ganham ou perdem de forma consistente/);
    await waitFor(() => expect(quadros.getByRole("row", { name: /Sapé/ })).toBeInTheDocument());
    expect(quadros.getByRole("columnheader", { name: "Tendência dos últimos 5 anos" })).toBeInTheDocument();
    expect(quadros.getByRole("row", { name: /Sapé/ })).toHaveTextContent("▲ sobe");
    expect(quadros.getByRole("row", { name: /Curimataú/ })).toHaveTextContent("■ estável");
    expect(quadros.getByRole("row", { name: /Esperança/ })).toHaveTextContent("sem estimativa");
    fireEvent.click(quadros.getByRole("button", { name: "Abrir Sapé" }));
    await waitFor(() => expect(router.history.location.pathname).toBe("/microrregiao/25021"));
  });

  it("os gráficos de apoio ficam recolhidos e os quadros só buscam as séries ao abrir", async () => {
    const fetchMock = vi.fn(respostaDeApi);
    vi.stubGlobal("fetch", fetchMock);
    renderizar("/uf/PB");
    await grafico(/Quem ganhou ou perdeu posição desde 2013\?/);
    await grafico(/microrregiões mais produtivas/);
    const chamadasDeSerie = () =>
      fetchMock.mock.calls.filter(([url]) => String(url).includes("/indicadores/serie")).length;
    const antes = chamadasDeSerie();
    expect(screen.queryByRole("heading", { level: 2, name: /ganham ou perdem de forma consistente/ })).toBeNull();
    expect(screen.queryByRole("heading", { level: 2, name: /ganharam ou perderam/ })).toBeNull();
    await abrirVerMais(/Microrregiões em quadros pequenos/);
    await grafico(/ganham ou perdem de forma consistente/);
    expect(chamadasDeSerie()).toBeGreaterThan(antes);
  });
  it("outra UF mostra só a inclinação, sem mapa de microrregiões nem quadros", async () => {
    renderizar("/uf/SP");
    await grafico(/Quem ganhou ou perdeu posição desde 2013\?/);
    expect(screen.queryByRole("heading", { level: 2, name: /microrregiões mais produtivas/ })).toBeNull();
    expect(screen.queryByRole("heading", { level: 2, name: /ganham ou perdem de forma consistente/ })).toBeNull();
  });
});
