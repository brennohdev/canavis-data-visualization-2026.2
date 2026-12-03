import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { criarRouter } from "@/router";
import { respostaDeApi } from "@/test/api-falsa";
import { achadosProibidos, padroesProibidos, textoVisivel } from "@/test/termos-proibidos";

function renderizar(url: string) {
  const router = criarRouter(createMemoryHistory({ initialEntries: [url] }));
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}

function abrirTodosOsDetalhes() {
  for (const detalhe of Array.from(document.querySelectorAll("details"))) {
    detalhe.setAttribute("open", "");
  }
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const TELAS = [
  "/",
  "/uf/PB",
  "/microrregiao/25021",
  "/municipios",
  "/municipio/2507507",
  "/cenarios",
  "/mercado",
  "/prioridades",
  "/metodologia",
] as const;

describe("a lista de termos proibidos", () => {
  it("pega o jargão interno e deixa passar texto comum", () => {
    expect(achadosProibidos(["Regra R12, ADR 0004, snapshot e media escala"]).length).toBeGreaterThanOrEqual(4);
    expect(achadosProibidos(["Em 2023, a produtividade ficou 5% abaixo das UFs de porte parecido."])).toEqual([]);
    expect(padroesProibidos().length).toBeGreaterThan(10);
  });
});

describe("texto que o cliente vê", () => {
  it.each(TELAS)("%s não mostra jargão interno", async (caminho) => {
    vi.stubGlobal("fetch", vi.fn(respostaDeApi));
    renderizar(caminho);
    await screen.findByRole("heading", { level: 1 });
    await screen.findByText("Filtros desta tela");
    await waitFor(() => expect(document.querySelector("[aria-busy='true']")).toBeNull());
    abrirTodosOsDetalhes();
    expect(achadosProibidos(textoVisivel(document))).toEqual([]);
  });

  it("os textos de leitura e o Por que vejo isto? não trazem código de regra nem termos técnicos", async () => {
    vi.stubGlobal("fetch", vi.fn(respostaDeApi));
    renderizar("/prioridades");
    await screen.findByText(/Caso 1/);
    const resumos = screen.getAllByText("Por que vejo isto?");
    for (const resumo of resumos) fireEvent.click(resumo);
    abrirTodosOsDetalhes();
    expect(achadosProibidos(textoVisivel(document))).toEqual([]);
    expect(document.body).toHaveTextContent("Revisão de área e tratos");
  });

  it("os estados vazio, ausente, 404 e erro também falam em português simples", async () => {
    vi.stubGlobal("fetch", vi.fn(respostaDeApi));
    for (const caminho of ["/municipios?area_min=999999", "/uf/XX", "/nao-existe"]) {
      renderizar(caminho);
      await waitFor(() =>
        expect(document.querySelector("[data-estado], h1")).not.toBeNull(),
      );
      await new Promise((resolver) => setTimeout(resolver, 50));
      abrirTodosOsDetalhes();
      expect(achadosProibidos(textoVisivel(document))).toEqual([]);
      cleanup();
    }
  });

  it("nenhuma tela diz que o conteúdo precisa de revisão do time", async () => {
    vi.stubGlobal("fetch", vi.fn(respostaDeApi));
    for (const caminho of TELAS) {
      renderizar(caminho);
      await screen.findByText("Filtros desta tela");
      expect(document.body.textContent ?? "").not.toMatch(/revis[aã]o do time|precisa de revis/i);
      cleanup();
    }
  });
});
