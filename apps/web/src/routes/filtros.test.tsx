import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { criarRouter } from "@/router";
import { respostaDeApi } from "@/test/api-falsa";

function renderizar(url: string) {
  const router = criarRouter(createMemoryHistory({ initialEntries: [url] }));
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return router;
}

function definirClipboard(valor: unknown) {
  Object.defineProperty(navigator, "clipboard", { value: valor, configurable: true });
}

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn(respostaDeApi));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  definirClipboard(undefined);
});

describe("cada controle muda a URL", () => {
  it.each([
    ["/", "Ano", "2021", "?ano=2021"],
    ["/", "Referência", "selecao", "?ref=selecao"],
    ["/", "Janela", "5", "?janela=5"],
    ["/", "Porte das UFs", "grande", "?tier=grande"],
    ["/", "Indicador", "mix", "?ind=mix"],
    ["/uf/PB", "Ano", "2020", "?ano=2020"],
    ["/uf/PB", "Referência", "participacao", "?ref=participacao"],
    ["/uf/PB", "Janela", "21", "?janela=21"],
    ["/uf/PB", "Meta (t/ha)", "65", "?meta=65"],
    ["/microrregiao/25021", "Ano", "2019", "?ano=2019"],
    ["/municipios", "Ano", "2021", "?ano=2021"],
    ["/municipios", "Área mínima (ha)", "100", "?area_min=100"],
    ["/municipios", "Ordem", "nome", "?ordem=nome"],
  ])("%s: %s = %s", async (caminho, rotulo, valor, busca) => {
    const router = renderizar(caminho);
    fireEvent.change(await screen.findByLabelText(rotulo), { target: { value: valor } });
    await waitFor(() => expect(router.history.location.search).toBe(busca));
  });

  it("/mercado: o período é um controle segmentado que muda a URL", async () => {
    const router = renderizar("/mercado");
    const grupo = await screen.findByRole("radiogroup", { name: "Período" });
    expect(within(grupo).getByRole("radio", { name: "12 meses" })).toBeChecked();
    fireEvent.click(within(grupo).getByRole("radio", { name: "5 anos" }));
    await waitFor(() => expect(router.history.location.search).toBe("?periodo=5a"));
    expect(within(grupo).getByRole("radio", { name: "5 anos" })).toBeChecked();
  });
  it("não envia meta fora da faixa", async () => {
    const router = renderizar("/uf/PB");
    fireEvent.change(await screen.findByLabelText("Meta (t/ha)"), { target: { value: "0" } });
    expect(router.history.location.search).toBe("");
  });
});

describe("barra de filtros por rota", () => {
  it.each([
    ["/", ["Ano", "Referência", "Porte das UFs", "Indicador", "Janela"]],
    ["/uf/PB", ["Ano", "Referência", "Janela", "Meta (t/ha)"]],
    ["/microrregiao/25021", ["Ano", "Janela"]],
    ["/municipio/2507507", ["Ano"]],
    ["/municipios", ["Ano", "Área mínima (ha)", "Ordem"]],
    ["/mercado", ["Período", "Câmbio (R$/US$)", "ICE (c/lb)"]],
  ])("%s mostra só os controles visíveis", async (caminho, rotulos) => {
    renderizar(caminho);
    const barra = await screen.findByRole("group", { name: "Filtros" });
    for (const rotulo of rotulos) expect(within(barra).getByLabelText(rotulo)).toBeInTheDocument();
    const controles =
      within(barra).queryAllByRole("combobox").length +
      within(barra).queryAllByRole("spinbutton").length +
      within(barra).queryAllByRole("radiogroup").length;
    expect(controles).toBe(rotulos.length);
  });

  it("/metodologia não tem controles", async () => {
    renderizar("/metodologia");
    const barra = await screen.findByRole("group", { name: "Filtros" });
    expect(within(barra).queryAllByRole("combobox")).toHaveLength(0);
  });
});

describe("chips, Limpar e Copiar link", () => {
  it("mostra chips só dos valores não padrão e remove pelo botão", async () => {
    const router = renderizar("/?ano=2021&janela=10");
    expect(await screen.findByText("Ano: 2021")).toBeInTheDocument();
    expect(screen.queryByText(/Janela:/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Remover filtro Ano" }));
    await waitFor(() => expect(router.history.location.search).toBe(""));
    expect(screen.queryByText("Ano: 2021")).toBeNull();
  });

  it("Limpar volta ao padrão e preserva os parâmetros retidos", async () => {
    const router = renderizar("/uf/PB?ano=2021&ref=selecao&tier=grande&meta=65");
    fireEvent.click(await screen.findByRole("button", { name: "Limpar" }));
    await waitFor(() => expect(router.history.location.search).toBe("?tier=grande"));
  });

  it("Copiar link grava a URL canônica no clipboard", async () => {
    const escrever = vi.fn().mockResolvedValue(undefined);
    definirClipboard({ writeText: escrever });
    renderizar("/uf/PB?ano=2021&ref=grupo&janela=10");
    fireEvent.click(await screen.findByRole("button", { name: "Copiar link" }));
    expect(await screen.findByText("Link copiado")).toBeInTheDocument();
    expect(escrever).toHaveBeenCalledWith(`${window.location.origin}/uf/PB?ano=2021`);
  });

  it("sem clipboard orienta a copiar da barra do navegador", async () => {
    renderizar("/uf/PB?ano=2021");
    fireEvent.click(await screen.findByRole("button", { name: "Copiar link" }));
    expect(
      await screen.findByText("Copie o endereço da barra do navegador"),
    ).toBeInTheDocument();
  });
});

describe("histórico", () => {
  it("voltar do navegador restaura os filtros", async () => {
    const router = renderizar("/");
    const ano = await screen.findByLabelText("Ano");
    fireEvent.change(ano, { target: { value: "2021" } });
    await waitFor(() => expect(router.history.location.search).toBe("?ano=2021"));
    router.history.back();
    await waitFor(() => expect(router.history.location.search).toBe(""));
    await waitFor(() => expect(screen.getByLabelText("Ano")).toHaveValue("2023"));
  });
});

describe("persistência pela interface", () => {
  it("de / para /uf/PB mantém ano e ref, e segue para a microrregião com ref", async () => {
    const router = renderizar("/?ano=2021&ref=selecao");
    fireEvent.click(await screen.findByRole("link", { name: "Ver a Paraíba" }));
    await waitFor(() => expect(router.history.location.pathname).toBe("/uf/PB"));
    expect(router.history.location.search).toBe("?ano=2021&ref=selecao");
    fireEvent.click(await screen.findByRole("link", { name: "Microrregião de Sapé" }));
    await waitFor(() => expect(router.history.location.pathname).toBe("/microrregiao/25021"));
    expect(router.history.location.search).toBe("?ano=2021&ref=selecao");
  });

  it("ir a / zera a meta", async () => {
    const router = renderizar("/uf/PB?meta=65&ano=2021");
    expect(await screen.findByText(/Cenário: meta 65 t\/ha/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("link", { name: "Início" }));
    await waitFor(() => expect(router.history.location.pathname).toBe("/"));
    expect(router.history.location.search).toBe("?ano=2021");
    expect(screen.queryByText(/Cenário:/)).toBeNull();
  });

  it("voltar ao realizado remove meta, câmbio e ICE", async () => {
    const router = renderizar("/uf/PB?meta=65&cambio=5&ice=20&ano=2021");
    fireEvent.click(await screen.findByRole("button", { name: "voltar ao realizado" }));
    await waitFor(() => expect(router.history.location.search).toBe("?ano=2021"));
  });
});

describe("números vindos da API", () => {
  it("/ muda o título e a barra conforme a referência", async () => {
    renderizar("/");
    expect(
      await screen.findByRole("heading", { level: 1, name: /produtividade 3,4% acima da média das UFs de porte parecido/ }),
    ).toBeInTheDocument();
    expect(screen.getByText("3,41 %", { exact: false, selector: "[data-kpi]" })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Referência"), { target: { value: "selecao" } });
    expect(
      await screen.findByRole("heading", { level: 1, name: /produtividade 17,0% abaixo da média das UFs/ }),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Referência"), { target: { value: "participacao" } });
    expect(
      await screen.findByRole("heading", { level: 1, name: /0,9% da produção das UFs com dados/ }),
    ).toBeInTheDocument();
  });
  it("/uf/PB mostra a diferença para a meta", async () => {
    renderizar("/uf/PB?meta=65");
    expect(await screen.findByText("Diferença para a meta")).toBeInTheDocument();
    expect(screen.getByText("-0,30 t/ha")).toBeInTheDocument();
  });
  it("/microrregiao mostra o panorama do território", async () => {
    renderizar("/microrregiao/25021");
    expect(await screen.findByText("Produtividade da microrregião")).toBeInTheDocument();
    expect(vi.mocked(fetch)).toHaveBeenCalledWith(
      "/api/v1/indicadores/panorama?territorio=microrregiao%3A25021&ano=2023",
    );
  });
  it("/municipios pagina de 20 em 20 e aplica a área mínima no cliente", async () => {
    const router = renderizar("/municipios");
    expect(await screen.findAllByText("Município 1")).not.toHaveLength(0);
    expect(screen.getByText(/Página 1 de 2, 25 municípios/)).toBeInTheDocument();
    expect(within(screen.getByRole("table", { name: /Municípios da Paraíba em 2023/ })).getAllByRole("row")).toHaveLength(21);
    fireEvent.click(screen.getByRole("button", { name: "Próxima página" }));
    await waitFor(() => expect(router.history.location.search).toBe("?pagina=2"));
    expect(await screen.findByText(/Página 2 de 2/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Área mínima (ha)"), { target: { value: "2000" } });
    await waitFor(() => expect(router.history.location.search).toBe("?area_min=2000"));
    expect(await screen.findByText(/Página 1 de 1, 6 municípios/)).toBeInTheDocument();
  });
});
