import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { cleanup, render, screen, within } from "@testing-library/react";
import { createMemoryHistory } from "@tanstack/react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { criarRouter } from "@/router";
import { respostaDeApi } from "@/test/api-falsa";
import { abrirVerMais } from "@/test/ver-mais";
function renderizar(url: string) {
  const router = criarRouter(createMemoryHistory({ initialEntries: [url] }));
  const client = new QueryClient();
  return render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
describe("rota /uf/PB", () => {
  it("mostra o achado no título, os KPIs e o texto dinâmico vindos da API", async () => {
    const fetchMock = vi.fn(respostaDeApi);
    vi.stubGlobal("fetch", fetchMock);
    const { container } = renderizar("/uf/PB?ano=2021");
    expect(
      await screen.findByRole("heading", { level: 1, name: /Paraíba em 2021: produtividade 3,4% acima/ }),
    ).toBeInTheDocument();
    expect(container.querySelector("[data-kpi]")).toHaveTextContent("64,70 t/ha");
    expect((await screen.findAllByText(/Paraíba, 2023: produtividade de/)).length).toBeGreaterThan(0);
    expect(fetchMock).toHaveBeenCalledWith("/api/v1/insights?territorio=uf%3A25&ano=2021&ref=grupo");
    expect(fetchMock).toHaveBeenCalledWith("/api/v1/indicadores/panorama?territorio=uf%3A25&ano=2021");
  });
  it("mostra a mensagem em português quando a API responde 503", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ detail: "Dados indisponíveis no momento." }), {
          status: 503,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );
    renderizar("/uf/PB?ano=2021");
    expect((await screen.findAllByRole("alert"))[0]).toHaveTextContent("Dados indisponíveis no momento.");
  });
  it("usa o ano padrão quando o ano da URL é inválido", async () => {
    const fetchMock = vi.fn(respostaDeApi);
    vi.stubGlobal("fetch", fetchMock);
    renderizar("/uf/PB?ano=abc");
    await screen.findByRole("heading", { level: 1, name: /Paraíba em 2023/ });
    expect(fetchMock).toHaveBeenCalledWith("/api/v1/indicadores/panorama?territorio=uf%3A25&ano=2023");
  });
  it("cada gráfico tem pergunta, texto alternativo e tabela equivalente", async () => {
    vi.stubGlobal("fetch", vi.fn(respostaDeApi));
    renderizar("/uf/PB");
    expect(
      await screen.findByRole("heading", { level: 2, name: /melhorou entre as fases ou 2023 é um ponto isolado/ }),
    ).toBeInTheDocument();
    await abrirVerMais(/Tendência recente da Paraíba/);
    await abrirVerMais(/Microrregiões em barras/);
    await abrirVerMais(/Microrregiões em quadros pequenos/);
    expect(
      await screen.findByRole("heading", { level: 2, name: /tendência dos últimos 10 anos/ }),
    ).toBeInTheDocument();
    await screen.findByRole("heading", { level: 2, name: /ganham ou perdem de forma consistente/ });
    await screen.findByRole("heading", { level: 2, name: /ganharam ou perderam/ });
    const imagens = await screen.findAllByRole("img");
    expect(imagens.length).toBeGreaterThanOrEqual(7);
    for (const imagem of imagens) expect(imagem).toHaveAccessibleName();
    expect(screen.getAllByText("Ver como tabela").length).toBeGreaterThanOrEqual(7);
  });
  it("não confunde zero registrado com sem informação na lista de microrregiões", async () => {
    vi.stubGlobal("fetch", vi.fn(respostaDeApi));
    const { container } = renderizar("/uf/PB");
    await abrirVerMais(/Microrregiões em barras/);
    await screen.findByRole("heading", { level: 2, name: /maior produtividade/ });
    const tabelas = container.querySelectorAll("figure table");
    const textos = Array.from(tabelas).map((tabela) => tabela.textContent ?? "");
    const doRanking = textos.find((texto) => texto.includes("0 · sem produção")) ?? "";
    expect(doRanking).toContain("Esperança");
    const umbuzeiro = within(container).getAllByRole("button", { name: "Abrir Umbuzeiro" })[0]?.closest("tr");
    expect(umbuzeiro).toHaveTextContent("sem informação");
    expect(umbuzeiro).not.toHaveTextContent("sem produção");
  });
  it("UF diferente da Paraíba mostra a Paraíba ao lado e não oferece microrregiões", async () => {
    vi.stubGlobal("fetch", vi.fn(respostaDeApi));
    renderizar("/uf/SP");
    expect((await screen.findAllByText(/^Paraíba:/))[0]).toHaveTextContent("Paraíba: 64,70 t/ha");
    expect(screen.getByText(/existem só para a Paraíba/)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /^Microrregião de/ })).toBeNull();
  });
});
