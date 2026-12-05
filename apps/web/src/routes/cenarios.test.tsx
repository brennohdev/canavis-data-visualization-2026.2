import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider, createMemoryHistory } from "@tanstack/react-router";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { criarRouter } from "@/router";
import { respostaDeApi } from "@/test/api-falsa";
function renderizar(url: string) {
  const router = criarRouter(createMemoryHistory({ initialEntries: [url] }));
  const resultado = render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return { router, ...resultado };
}
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
describe("rota /cenarios", () => {
  it("mostra base e dois alternativos lado a lado, sem selo de cenário", async () => {
    const fetchMock = vi.fn(respostaDeApi);
    vi.stubGlobal("fetch", fetchMock);
    const { container } = renderizar("/cenarios");
    expect(
      await screen.findByRole("heading", { level: 1, name: /2,1 t\/ha acima da média ponderada das UFs de porte parecido/ }),
    ).toBeInTheDocument();
    const metas = await screen.findAllByRole("heading", { level: 2, name: /Base · média ponderada das UFs de porte parecido/ });
    expect(metas).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 2, name: /Alternativo 1 · média ponderada das UFs/ })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: /Alternativo 2 · máximo da própria série/ })).toBeInTheDocument();
    expect(container.querySelector("[data-cenario='ativo']")).toBeNull();
    expect(container.querySelector("[data-cartao='ativo']")).toBeNull();
    expect(fetchMock).toHaveBeenCalledWith("/api/v1/cenarios/simular?uf=PB&ano=2023&ref=grupo");
  });
  it("o painel de leitura é aria-live e traz o Por que vejo isto? com evidências", async () => {
    vi.stubGlobal("fetch", vi.fn(respostaDeApi));
    const { container } = renderizar("/cenarios?meta=70");
    await screen.findByRole("heading", { level: 1, name: /faltaram 5,3 t\/ha para a meta de 70 t\/ha/ });
    const painel = container.querySelector("[aria-live='polite'] .leitura");
    expect(painel).not.toBeNull();
    expect(painel).toHaveTextContent("não é previsão");
    const detalhes = screen.getByText("Por que vejo isto?").closest("details");
    expect(detalhes).not.toBeNull();
    expect(within(detalhes as HTMLElement).getByText(/Números usados: Meta: 70 t\/ha/)).toBeInTheDocument();
  });
  it("o cenário da URL vira selo, cartão ativo e chamada com os mesmos parâmetros", async () => {
    const fetchMock = vi.fn(respostaDeApi);
    vi.stubGlobal("fetch", fetchMock);
    const { container } = renderizar("/cenarios?meta=70&cambio=6.2&ice=15&ref=selecao");
    await screen.findByRole("heading", { level: 2, name: /Seu cenário · meta informada/ });
    expect(container.querySelector("[data-cenario='ativo']")).not.toBeNull();
    expect(container.querySelectorAll("[data-cartao='ativo']")).toHaveLength(2);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/cenarios/simular?uf=PB&ano=2023&ref=selecao&meta=70&cambio=6.2&ice=15",
    );
  });
  it("mudar a meta muda o texto da leitura, não só o número", async () => {
    vi.stubGlobal("fetch", vi.fn(respostaDeApi));
    const { container } = renderizar("/cenarios?meta=70");
    await screen.findByRole("heading", { level: 1, name: /faltaram/ });
    const antes = container.querySelector(".leitura")?.textContent ?? "";
    cleanup();
    renderizar("/cenarios?meta=60");
    await screen.findByRole("heading", { level: 1, name: /acima da meta de 60 t\/ha/ });
    const depois = document.querySelector(".leitura")?.textContent ?? "";
    expect(antes).toContain("faltaram");
    expect(depois).toContain("acima");
    expect(depois).not.toContain("faltaram");
  });
  it("todo texto de açúcar em reais traz a ressalva não é previsão", async () => {
    vi.stubGlobal("fetch", vi.fn(respostaDeApi));
    renderizar("/cenarios?cambio=6");
    await screen.findByRole("heading", { level: 2, name: /Seu cenário · valores informados/ });
    const secao = screen.getByRole("region", { name: "Comparação: açúcar em reais" });
    const cartoes = secao.querySelectorAll("[data-valor]");
    expect(cartoes).toHaveLength(4);
    for (const cartao of cartoes) {
      expect(cartao.parentElement).toHaveTextContent("não é previsão");
    }
  });
  it("voltar ao realizado remove os parâmetros de cenário da URL", async () => {
    vi.stubGlobal("fetch", vi.fn(respostaDeApi));
    const { router } = renderizar("/cenarios?meta=70&cambio=6.2&ano=2021");
    fireEvent.click(await screen.findByRole("button", { name: "voltar ao realizado" }));
    await vi.waitFor(() => expect(router.state.location.search).toEqual({ ano: "2021" }));
  });
  it("parâmetro fora da faixa cai no padrão e avisa", async () => {
    const fetchMock = vi.fn(respostaDeApi);
    vi.stubGlobal("fetch", fetchMock);
    renderizar("/cenarios?meta=300&ice=1");
    expect(await screen.findByText(/Ajustamos o parâmetro meta/)).toBeInTheDocument();
    expect(screen.getByText(/Ajustamos o parâmetro ICE/)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith("/api/v1/cenarios/simular?uf=PB&ano=2023&ref=grupo");
  });
  it("avisa quando a referência de participação não define meta", async () => {
    vi.stubGlobal("fetch", vi.fn(respostaDeApi));
    renderizar("/cenarios?ref=participacao");
    expect(await screen.findByText(/não define meta/)).toBeInTheDocument();
  });
  it("mostra a mensagem da API quando a simulação falha", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ detail: "Sem dados para a UF «PB» no ano 2023." }), {
          status: 404,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );
    renderizar("/cenarios");
    expect((await screen.findAllByRole("alert"))[0]).toHaveTextContent("Sem dados para a UF");
  });
});
