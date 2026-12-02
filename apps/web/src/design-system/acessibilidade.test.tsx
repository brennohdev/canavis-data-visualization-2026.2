import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider, createMemoryHistory } from "@tanstack/react-router";
import { cleanup, render, screen } from "@testing-library/react";
import axe from "axe-core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { criarRouter } from "@/router";
import { respostaDeApi } from "@/test/api-falsa";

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
    await screen.findByRole("heading", { level: 2, name: /Quais UFs produzem/ });
    expect(await violacoes(container)).toEqual([]);
  });

  it("/uf/PB?ano=2021 não tem violações", async () => {
    vi.stubGlobal("fetch", vi.fn(respostaDeApi));
    const { container } = renderizar("/uf/PB?ano=2021");
    await screen.findByRole("heading", { level: 2, name: /microrregiões da Paraíba têm a maior/ });
    expect(await violacoes(container)).toEqual([]);
  });
  it("/mercado com os gráficos carregados não tem violações", async () => {
    vi.stubGlobal("fetch", vi.fn(respostaDeApi));
    const { container } = renderizar("/mercado?periodo=5a&cambio=5.5&ice=20");
    await screen.findByText("Câmbio: dólar PTAX (venda)");
    expect((await screen.findAllByText("Ver como tabela")).length).toBeGreaterThanOrEqual(4);
    expect(await violacoes(container)).toEqual([]);
  });
  it.each(["/municipios?ano=2021&ordem=nome", "/uf/PB?meta=65&ano=abc", "/mercado", "/metodologia"])(
    "%s não tem violações",
    async (url) => {
      vi.stubGlobal("fetch", vi.fn(respostaDeApi));
      const { container } = renderizar(url);
      await screen.findByText("Estado da visão");
      expect(await violacoes(container)).toEqual([]);
    },
  );
});
