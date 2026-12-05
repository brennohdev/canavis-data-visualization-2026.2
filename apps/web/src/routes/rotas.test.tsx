import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { criarRouter } from "@/router";
import { respostaDeApi } from "@/test/api-falsa";
const INVALIDOS =
  "ano=abc&ref=x&tier=y&ind=z&janela=7&meta=0&cambio=99&ice=abc&micro=1&area_min=-1&ordem=q&pagina=0&uf=pb";
const CAMINHOS = [
  "/",
  "/uf/PB",
  "/microrregiao/25001",
  "/municipios",
  "/municipio/2507507",
  "/cenarios",
  "/mercado",
  "/prioridades",
  "/metodologia",
];
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
describe("parâmetros inválidos nas 9 rotas", () => {
  it.each(CAMINHOS)("%s abre sem alerta nem exceção", async (caminho) => {
    vi.stubGlobal("fetch", vi.fn(respostaDeApi));
    const router = criarRouter(
      createMemoryHistory({ initialEntries: [`${caminho}?${INVALIDOS}`] }),
    );
    render(
      <QueryClientProvider client={new QueryClient()}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    );
    expect(await screen.findByRole("heading", { level: 1 })).toBeInTheDocument();
    expect(await screen.findByText("Filtros desta tela")).toBeInTheDocument();
    if (caminho !== "/metodologia") {
      expect(screen.getAllByText(/Ajustamos o parâmetro/).length).toBeGreaterThan(0);
    }
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
