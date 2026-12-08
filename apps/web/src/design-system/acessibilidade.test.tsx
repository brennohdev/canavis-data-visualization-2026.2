import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider, createMemoryHistory } from "@tanstack/react-router";
import { cleanup, render, screen } from "@testing-library/react";
import axe from "axe-core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { criarRouter } from "@/router";
import { respostaDeApi } from "@/test/api-falsa";
import { abrirVerMais } from "@/test/ver-mais";

function renderizar(url: string) {
  const router = criarRouter(createMemoryHistory({ initialEntries: [url] }));
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}

async function violacoes(container: HTMLElement) {
  const resultado = await axe.run(container, {
    rules: { "color-contrast": { enabled: false } },
  });
  return resultado.violations.map((v) => `${v.id}: ${v.help}`);
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("acessibilidade com axe-core", () => {
  it("/ não tem violações", async () => {
    vi.stubGlobal("fetch", vi.fn(respostaDeApi));
    const { container } = renderizar("/");
    await screen.findByRole("heading", { level: 2, name: /Qual é a produtividade/ });
    expect(await violacoes(container)).toEqual([]);
  });

  it("/uf/PB?ano=2021 não tem violações", async () => {
    vi.stubGlobal("fetch", vi.fn(respostaDeApi));
    const { container } = renderizar("/uf/PB?ano=2021");
    await abrirVerMais(/Tendência recente da Paraíba/);
    await abrirVerMais(/Microrregiões em barras/);
    await abrirVerMais(/Microrregiões em quadros pequenos/);
    await screen.findByRole("heading", { level: 2, name: /microrregiões da Paraíba têm a maior/ });
    await screen.findByRole("heading", { level: 2, name: /ganham ou perdem de forma consistente/ });
    expect(await violacoes(container)).toEqual([]);
  });
  it("/mercado com os gráficos carregados não tem violações", async () => {
    vi.stubGlobal("fetch", vi.fn(respostaDeApi));
    const { container } = renderizar("/mercado?periodo=5a&cambio=5.5&ice=20");
    await screen.findByText("Câmbio: dólar PTAX (venda)");
    await abrirVerMais(/Produção e exportação por país/);
    expect((await screen.findAllByText("Ver como tabela")).length).toBeGreaterThanOrEqual(5);
    expect(await violacoes(container)).toEqual([]);
  });
  it.each(["/municipios?ano=2021&ordem=nome", "/uf/PB?meta=65&ano=abc", "/mercado", "/metodologia"])(
    "%s não tem violações",
    async (url) => {
      vi.stubGlobal("fetch", vi.fn(respostaDeApi));
      const { container } = renderizar(url);
      await screen.findByText("Filtros desta tela");
      expect(await violacoes(container)).toEqual([]);
    },
  );
  it("/metodologia com fontes, limitações e fichas carregadas não tem violações", async () => {
    vi.stubGlobal("fetch", vi.fn(respostaDeApi));
    const { container } = renderizar("/metodologia");
    await screen.findByRole("heading", { level: 2, name: "Parâmetros e premissas" });
    expect(await violacoes(container)).toEqual([]);
  });
  it("estado vazio com sugestão não tem violações", async () => {
    vi.stubGlobal("fetch", vi.fn(respostaDeApi));
    const { container } = renderizar("/municipios?area_min=999999");
    await screen.findByRole("button", { name: "Remover a área mínima" });
    expect(await violacoes(container)).toEqual([]);
  });
  it("404 e UF ausente não têm violações", async () => {
    vi.stubGlobal("fetch", vi.fn(respostaDeApi));
    const { container } = renderizar("/nao-existe");
    await screen.findByRole("heading", { level: 1, name: "Não encontramos esta página" });
    expect(await violacoes(container)).toEqual([]);
    cleanup();
    const outra = renderizar("/uf/XX");
    await screen.findByText("Não encontramos a UF XX");
    expect(await violacoes(outra.container)).toEqual([]);
  });
});
