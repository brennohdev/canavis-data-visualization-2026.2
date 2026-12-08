import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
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

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("casca da aplicação", () => {
  it.each([
    ["/", "Panorama"],
    ["/uf/PB", "Panorama"],
    ["/municipios", "Panorama"],
    ["/cenarios", "Cenários"],
    ["/mercado", "Mercado"],
    ["/prioridades", "Prioridades"],
    ["/metodologia", "Metodologia"],
  ])(
    "%s marca só %s como página atual na navegação",
    async (caminho, ativo) => {
      vi.stubGlobal("fetch", vi.fn(respostaDeApi));
      renderizar(caminho);
      const nav = await screen.findByRole("navigation", { name: "Principal" });
      const atuais = within(nav)
        .getAllByRole("link")
        .filter((link) => link.getAttribute("aria-current") === "page");
      expect(atuais.map((link) => link.textContent)).toEqual([ativo]);
    },
  );
  it("cabeçalho tem a logo e a barra de filtros; rodapé tem fontes, data e Metodologia", async () => {
    vi.stubGlobal("fetch", vi.fn(respostaDeApi));
    renderizar("/mercado");
    const cabecalho = await screen.findByRole("banner");
    expect(
      within(cabecalho).getByRole("link", { name: "CanaVis" }),
    ).toBeInTheDocument();
    expect(
      within(cabecalho).getByRole("group", { name: "Filtros" }),
    ).toBeInTheDocument();
    const rodape = screen.getByRole("contentinfo");
    expect(rodape).toHaveTextContent("Fontes:");
    expect(rodape).toHaveTextContent("Produção municipal do IBGE até 2023");
    expect(
      within(rodape).getByRole("link", { name: "Metodologia" }),
    ).toHaveAttribute("href", "/metodologia");
  });
  it("o título de /mercado afirma o achado do recorte", async () => {
    vi.stubGlobal("fetch", vi.fn(respostaDeApi));
    renderizar("/mercado?periodo=12m");
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /O açúcar em reais (subiu|caiu) .* nos últimos 12 meses/,
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("Mercado internacional")).toBeInTheDocument();
  });
  it("a KPI de mercado mostra direção com seta e sinal", async () => {
    vi.stubGlobal("fetch", vi.fn(respostaDeApi));
    renderizar("/mercado?periodo=12m");
    await screen.findByText("Dólar PTAX mais recente");
    await waitFor(() =>
      expect(
        document.querySelectorAll("[data-direcao]").length,
      ).toBeGreaterThanOrEqual(3),
    );
    for (const direcao of document.querySelectorAll("[data-direcao]")) {
      expect(direcao.textContent).toMatch(/[▲▼■]/);
    }
  });
});

describe("index.html", () => {
  const html = readFileSync(
    path.resolve(import.meta.dirname, "../../index.html"),
    "utf8",
  );
  it("liga o favicon SVG e descreve o produto no título", () => {
    expect(html).toContain(
      'rel="icon" type="image/svg+xml" href="/favicon.svg"',
    );
    expect(html).toContain(
      "<title>CanaVis · Comparação regional da cana-de-açúcar</title>",
    );
  });
  it("o favicon copia o símbolo final para os assets de runtime", () => {
    const svg = readFileSync(
      path.resolve(import.meta.dirname, "../../public/favicon.svg"),
      "utf8",
    );
    const final = readFileSync(
      path.resolve(import.meta.dirname, "../../../../docs/icons/Cana.svg"),
      "utf8",
    );
    expect(svg).toBe(final);
  });
});
