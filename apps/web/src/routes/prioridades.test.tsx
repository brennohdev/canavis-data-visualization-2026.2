import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider, createMemoryHistory } from "@tanstack/react-router";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { criarRouter } from "@/router";
import { PRIORIDADES_RECUSA, respostaDeApi } from "@/test/api-falsa";
function renderizar(url: string) {
  const router = criarRouter(createMemoryHistory({ initialEntries: [url] }));
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}
function respostaJson(corpo: unknown) {
  return new Response(JSON.stringify(corpo), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
describe("rota /prioridades", () => {
  it("mostra 3 casos com ação sugerida, link e por que vejo isto", async () => {
    const fetchMock = vi.fn(respostaDeApi);
    vi.stubGlobal("fetch", fetchMock);
    const { container } = renderizar("/prioridades?ano=2021");
    expect(
      await screen.findByRole("heading", { level: 1, name: "Paraíba em 2021: 3 casos para levar à reunião" }),
    ).toBeInTheDocument();
    const casos = container.querySelectorAll("[data-prioridade]");
    expect(casos).toHaveLength(3);
    const primeiro = casos[0] as HTMLElement;
    expect(within(primeiro).getByText(/Ação sugerida:/)).toBeInTheDocument();
    expect(within(primeiro).getByRole("link", { name: /Abrir a UF e confirmar a área colhida/ })).toHaveAttribute(
      "href",
      expect.stringContaining("/uf/PB"),
    );
    expect(within(primeiro).getByText("Por que vejo isto?")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith("/api/v1/prioridades?uf=PB&ano=2021&n=3&mercado=true");
  });
  it("leva o caso de mercado para /mercado", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        String(url).includes("/prioridades")
          ? respostaJson({
              itens: [
                {
                  regra_id: "R11",
                  funcao: "destacar",
                  texto: "Até 2026-12-01, o açúcar em reais subiu 12,00% em cerca de 90 dias.",
                  severidade: "atencao",
                  evidencias: { variacao_pct: 12 },
                  limitacoes: [],
                },
              ],
            })
          : respostaDeApi(url),
      ),
    );
    renderizar("/prioridades");
    expect(await screen.findByRole("link", { name: "Conferir câmbio e ICE" })).toHaveAttribute("href", expect.stringContaining("/mercado"));
  });
  it("a recusa por cobertura aparece no lugar dos casos, com orientação", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        String(url).includes("/prioridades") ? respostaJson(PRIORIDADES_RECUSA) : respostaDeApi(url),
      ),
    );
    const { container } = renderizar("/prioridades");
    expect(
      await screen.findByRole("heading", { level: 1, name: "Paraíba em 2023: sem base para recomendar casos" }),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/Dados insuficientes para recomendar nesta combinação/).length).toBeGreaterThan(0);
    expect(container.querySelector("[data-recusa='cobertura']")).not.toBeNull();
    expect(container.querySelectorAll("[data-prioridade]")).toHaveLength(0);
    expect(screen.getAllByRole("link", { name: "Ver a metodologia" }).length).toBeGreaterThan(0);
  });
  it("avisa quando nenhuma regra se aplica", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        String(url).includes("/prioridades") ? respostaJson({ itens: [] }) : respostaDeApi(url),
      ),
    );
    renderizar("/prioridades");
    expect(await screen.findByRole("heading", { level: 1, name: /nenhum caso passa pelos critérios/ })).toBeInTheDocument();
  });
});
