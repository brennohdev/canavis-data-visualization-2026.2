import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { criarRouter } from "@/router";
import {
  MERCADO_ACUCAR,
  MERCADO_CAMBIO,
  MERCADO_PAISES,
  respostaDeApi,
} from "@/test/api-falsa";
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
function json(corpo: unknown, status = 200) {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
function fonteForaDoAr<T extends { fontes: { fonte_id: string }[]; series: { fonte_id: string; pontos: unknown[] }[] }>(
  base: T,
  id: string,
): T {
  return {
    ...base,
    fontes: base.fontes.map((f) =>
      f.fonte_id === id ? { ...f, status: "falha", erro: "timeout", dado_ate: null } : f,
    ),
    series: base.series.map((s) => (s.fonte_id === id ? { ...s, pontos: [] } : s)),
  };
}
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
describe("/mercado", () => {
  it("mostra os gráficos, a tabela equivalente de cada um e a leitura com data e fonte", async () => {
    vi.stubGlobal("fetch", vi.fn(respostaDeApi));
    renderizar("/mercado");
    expect(await screen.findByText("Câmbio: dólar PTAX (venda)")).toBeInTheDocument();
    expect(
      await screen.findByRole("heading", { name: /ICE açúcar nº 11 \(Yahoo Finance, fonte não oficial\) em reais por tonelada/ }),
    ).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: /Posicionamento COT/ })).toBeInTheDocument();
    expect(screen.getAllByText("Ver como tabela")).toHaveLength(3);
    expect(screen.queryByRole("heading", { name: /por país, ano comercial/ })).toBeNull();
    await abrirVerMais(/Produção e exportação por país/);
    expect(await screen.findByRole("heading", { name: /Produção de açúcar por país, ano comercial 2026/ })).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: /Exportações de açúcar por país, ano comercial 2026/ })).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: /Posicionamento COT/ })).toBeInTheDocument();
    expect(screen.getAllByText("Ver como tabela")).toHaveLength(5);
    expect(screen.getAllByRole("img").length).toBeGreaterThanOrEqual(5);
    const leitura = document.querySelector(".leitura");
    expect(leitura).toHaveTextContent("30/11/2026");
    expect(leitura).toHaveTextContent("Banco Central do Brasil: dólar PTAX (venda)");
    const fontes = screen.getByRole("list", { name: "Fontes de mercado" });
    expect(within(fontes).getAllByText("Cópia salva").length).toBeGreaterThanOrEqual(3);
    expect(within(fontes).getByText("Fonte não oficial")).toBeInTheDocument();
    expect(within(fontes).getByText(/330 dias de atraso/)).toBeInTheDocument();
  });
  it.each([
    ["3m", "bruta"],
    ["12m", "bruta"],
    ["5a", "mensal"],
  ])("período %s vira desde calculado e agregação %s", async (periodo, agregacao) => {
    const chamadas = vi.fn(respostaDeApi);
    vi.stubGlobal("fetch", chamadas);
    renderizar(`/mercado?periodo=${periodo}`);
    await screen.findByText("Câmbio: dólar PTAX (venda)");
    const urls = chamadas.mock.calls.map(([url]) => new URL(String(url), "http://x"));
    const cambio = urls.find((u) => u.pathname === "/api/v1/mercado/cambio");
    expect(cambio?.searchParams.get("desde")).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(cambio?.searchParams.get("agregacao")).toBe(agregacao);
    const paises = urls.find((u) => u.pathname === "/api/v1/mercado/paises");
    expect(paises?.searchParams.has("desde")).toBe(false);
  });
  it("trocar o período pelo seletor muda a URL e refaz a consulta", async () => {
    const chamadas = vi.fn(respostaDeApi);
    vi.stubGlobal("fetch", chamadas);
    const router = renderizar("/mercado");
    await screen.findByText("Câmbio: dólar PTAX (venda)");
    fireEvent.click(screen.getByRole("radio", { name: "5 anos" }));
    await waitFor(() => expect(router.history.location.search).toBe("?periodo=5a"));
    await waitFor(() =>
      expect(
        chamadas.mock.calls.some(([url]) => String(url).includes("mercado/cambio") && String(url).includes("agregacao=mensal")),
      ).toBe(true),
    );
  });
  it("mostra o preço em reais do cenário com ICE e câmbio da URL", async () => {
    vi.stubGlobal("fetch", vi.fn(respostaDeApi));
    renderizar("/mercado?ice=20&cambio=5.5");
    expect(await screen.findByText("R$ 2.425/t")).toBeInTheDocument();
    expect(screen.getByText(/20,00 US¢\/lb e R\$ 5,50/)).toBeInTheDocument();
  });
  it("com o Yahoo fora do ar a tela avisa, usa o FRED e segue funcionando", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        String(url).includes("/mercado/acucar")
          ? json(fonteForaDoAr(MERCADO_ACUCAR, "yahoo"))
          : respostaDeApi(url),
      ),
    );
    renderizar("/mercado");
    expect(await screen.findByRole("heading", { name: /Posicionamento COT/ })).toBeInTheDocument();
    expect(await screen.findByText("Câmbio: dólar PTAX (venda)")).toBeInTheDocument();
    const fontes = screen.getByRole("list", { name: "Fontes de mercado" });
    const yahoo = fontes.querySelector("[data-fonte='yahoo']");
    expect(yahoo).toHaveAttribute("data-estado", "fora");
    expect(within(yahoo as HTMLElement).getByRole("status")).toHaveTextContent("Fonte fora do ar");
    expect(
      await screen.findByText("O Yahoo Finance está fora do ar. A série mostrada é a mensal do FMI via FRED."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getAllByText("Ver como tabela").length).toBeGreaterThanOrEqual(3);
  });
  it("com o câmbio fora do ar mostra o açúcar em US¢/lb e avisa", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        String(url).includes("/mercado/cambio")
          ? json(fonteForaDoAr(MERCADO_CAMBIO, "bcb_sgs"))
          : respostaDeApi(url),
      ),
    );
    renderizar("/mercado");
    expect(
      await screen.findByText("Sem o câmbio PTAX agora, o açúcar aparece em US¢/lb e não em reais."),
    ).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: /Posicionamento COT/ })).toBeInTheDocument();
    expect(screen.getByText(/Sem dados de Banco Central do Brasil: dólar PTAX \(venda\) agora/)).toBeInTheDocument();
  });
  it("com um endpoint em 503 mostra o erro e as outras seções seguem", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        String(url).includes("/mercado/cot")
          ? json({ detail: "Dados de mercado indisponíveis no momento. Tente novamente mais tarde." }, 503)
          : respostaDeApi(url),
      ),
    );
    renderizar("/mercado");
    expect(await screen.findByRole("alert")).toHaveTextContent("Dados de mercado indisponíveis");
    expect(await screen.findByText("Câmbio: dólar PTAX (venda)")).toBeInTheDocument();
    await abrirVerMais(/Produção e exportação por país/);
    expect(await screen.findByRole("heading", { name: /Produção de açúcar por país/ })).toBeInTheDocument();
  });
  it("com todos os dados de mercado em 503 a tela de PAM segue funcionando", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        String(url).includes("/mercado/") ? json({ detail: "indisponível" }, 503) : respostaDeApi(url),
      ),
    );
    renderizar("/mercado");
    await screen.findByRole("alert");
    cleanup();
    renderizar("/uf/PB?ano=2021");
    expect(
      await screen.findByRole("heading", { level: 1, name: /Paraíba em 2021/ }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });
  it("PAM não consulta nenhum endpoint de mercado", async () => {
    const chamadas = vi.fn(respostaDeApi);
    vi.stubGlobal("fetch", chamadas);
    renderizar("/uf/PB");
    await screen.findByRole("heading", { level: 1, name: /Paraíba em 2023/ });
    expect(chamadas.mock.calls.some(([url]) => String(url).includes("/mercado/"))).toBe(false);
  });
  it("sem países com dado mostra o aviso da seção", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        String(url).includes("/mercado/paises")
          ? json(fonteForaDoAr(MERCADO_PAISES, "usda_psd"))
          : respostaDeApi(url),
      ),
    );
    renderizar("/mercado");
    await abrirVerMais(/Produção e exportação por país/);
    expect(await screen.findByText(/Sem dados de USDA: oferta e demanda de açúcar por país \(anual\) agora/)).toBeInTheDocument();
  });
});
