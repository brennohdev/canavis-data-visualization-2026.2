import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ROTAS } from "@/lib/busca";
import { INDICADORES_POR_ROTA, NOME_DO_INDICADOR } from "@/lib/definicoes";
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
function resposta(status: number, corpo: unknown) {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn(respostaDeApi));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
const CAMINHOS: Record<(typeof ROTAS)[number], string> = {
  panorama: "/",
  uf: "/uf/PB",
  microrregiao: "/microrregiao/25021",
  municipios: "/municipios",
  municipio: "/municipio/2507507",
  cenarios: "/cenarios",
  mercado: "/mercado",
  prioridades: "/prioridades",
  metodologia: "/metodologia",
};
describe("estado vazio com sugestão do backend", () => {
  it("área mínima sem resultado mostra a frase, a sugestão e remove o filtro ao clicar", async () => {
    const router = renderizar("/municipios?area_min=999999");
    const vazio = await screen.findByText("Nenhum registro atende a esta combinação de filtros");
    const caixa = vazio.closest("[data-estado='vazio']") as HTMLElement;
    expect(await within(caixa).findByText(/Sem a área mínima de .*, há 25 municípios\./)).toBeInTheDocument();
    expect(screen.queryByRole("table", { name: /Municípios da Paraíba/ })).toBeNull();
    const chamadas = vi.mocked(fetch).mock.calls.map(([endereco]) => String(endereco));
    expect(chamadas.some((e) => e.includes("/api/v1/filtros/municipios/sugestao?") && e.includes("area_min=999999"))).toBe(true);
    fireEvent.click(within(caixa).getByRole("button", { name: "Remover a área mínima" }));
    await waitFor(() => expect(router.state.location.search).not.toHaveProperty("area_min"));
    expect(await screen.findByRole("table", { name: /Municípios da Paraíba/ })).toBeInTheDocument();
    expect(screen.queryByText("Nenhum registro atende a esta combinação de filtros")).toBeNull();
  });
  it("sem sugestão, mostra só a frase", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string | URL | Request) =>
        String(url).includes("/filtros/municipios/sugestao")
          ? Promise.resolve(resposta(200, { resultados: 0, sugestao: null }))
          : respostaDeApi(url),
      ),
    );
    renderizar("/municipios?area_min=999999");
    const vazio = await screen.findByText("Nenhum registro atende a esta combinação de filtros");
    await waitFor(() =>
      expect(vi.mocked(fetch).mock.calls.some(([e]) => String(e).includes("/sugestao"))).toBe(true),
    );
    expect(within(vazio.closest("[data-estado='vazio']") as HTMLElement).queryByRole("button")).toBeNull();
  });
  it("com resultado não pergunta ao backend nem mostra o vazio", async () => {
    renderizar("/municipios");
    await screen.findByRole("table", { name: /Municípios da Paraíba/ });
    expect(screen.queryByText("Nenhum registro atende a esta combinação de filtros")).toBeNull();
    expect(vi.mocked(fetch).mock.calls.some(([e]) => String(e).includes("/sugestao"))).toBe(false);
  });
});
describe("estado vazio com sugestão do backend no Panorama e nas Prioridades", () => {
  function semItensNoRanking(sugestao: unknown) {
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string | URL | Request) => {
        const endereco = String(url);
        if (endereco.includes("/indicadores/ranking")) {
          return Promise.resolve(resposta(200, { nivel: "uf", indicador: "x", ano: 2023, itens: [] }));
        }
        if (endereco.includes("/filtros/panorama/sugestao")) return Promise.resolve(resposta(200, sugestao));
        return respostaDeApi(url);
      }),
    );
  }
  it("Panorama sem pares sugere remover o filtro de porte e aplica ao clicar", async () => {
    semItensNoRanking({ resultados: 0, sugestao: { filtro: "tier", resultados: 14, valor: null } });
    const router = renderizar("/?tier=pequena");
    const vazio = await screen.findByText("Nenhum registro atende a esta combinação de filtros");
    const caixa = vazio.closest("[data-estado='vazio']") as HTMLElement;
    expect(await within(caixa).findByText("Sem o filtro de porte, há 14 UFs na comparação.")).toBeInTheDocument();
    const chamadas = vi.mocked(fetch).mock.calls.map(([endereco]) => String(endereco));
    expect(chamadas.some((e) => e.includes("/filtros/panorama/sugestao?") && e.includes("tier=pequena"))).toBe(true);
    fireEvent.click(within(caixa).getByRole("button", { name: "Remover o filtro de porte" }));
    await waitFor(() => expect(router.state.location.search).not.toHaveProperty("tier"));
  });
  it("Panorama sem pares no ano sugere outro ano e troca o ano ao clicar", async () => {
    semItensNoRanking({ resultados: 0, sugestao: { filtro: "ano", resultados: 5, valor: "2021" } });
    const router = renderizar("/?ano=2018");
    const caixa = (await screen.findByText("Nenhum registro atende a esta combinação de filtros")).closest(
      "[data-estado='vazio']",
    ) as HTMLElement;
    expect(await within(caixa).findByText("Em 2021, há 5 UFs na comparação.")).toBeInTheDocument();
    fireEvent.click(within(caixa).getByRole("button", { name: "Ver 2021" }));
    await waitFor(() => expect(router.state.location.search).toMatchObject({ ano: "2021" }));
  });
  it("Prioridades sem casos sugere outro ano e troca o ano ao clicar", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string | URL | Request) =>
        String(url).includes("/api/v1/prioridades")
          ? Promise.resolve(resposta(200, { itens: [] }))
          : respostaDeApi(url),
      ),
    );
    const router = renderizar("/prioridades?ano=2019");
    const caixa = (await screen.findByText("Nenhum registro atende a esta combinação de filtros")).closest(
      "[data-estado='vazio']",
    ) as HTMLElement;
    expect(await within(caixa).findByText("Em 2022, há 2 casos para levar à reunião.")).toBeInTheDocument();
    const chamadas = vi.mocked(fetch).mock.calls.map(([endereco]) => String(endereco));
    expect(chamadas.some((e) => e.includes("/filtros/prioridades/sugestao?") && e.includes("ano=2019"))).toBe(true);
    fireEvent.click(within(caixa).getByRole("button", { name: "Ver 2022" }));
    await waitFor(() => expect(router.state.location.search).toMatchObject({ ano: "2022" }));
  });
  it("Prioridades com casos não pergunta ao backend", async () => {
    renderizar("/prioridades");
    await screen.findByRole("heading", { level: 2, name: /Caso 1/ });
    expect(vi.mocked(fetch).mock.calls.some(([e]) => String(e).includes("/filtros/prioridades/sugestao"))).toBe(false);
  });
});
describe("estado de carregamento", () => {
  it("mostra o esqueleto e, após 8 s, o aviso e o botão que refaz a consulta", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let chamadas = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string | URL | Request) => {
        if (String(url).includes("/api/v1/metodologia")) {
          chamadas += 1;
          return chamadas === 1 ? new Promise<Response>(() => undefined) : respostaDeApi(url);
        }
        return respostaDeApi(url);
      }),
    );
    renderizar("/metodologia");
    await waitFor(() => expect(document.querySelector("[aria-busy='true']")).not.toBeNull());
    expect(screen.queryByRole("button", { name: "Tentar de novo" })).toBeNull();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(8000);
    });
    expect(screen.getByText(/Está demorando mais do que o normal/)).toBeInTheDocument();
    vi.useRealTimers();
    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    await waitFor(() => expect(chamadas).toBe(2));
    expect(await screen.findByRole("heading", { level: 2, name: "Fontes e licenças" })).toBeInTheDocument();
  });
  it("o esqueleto de gráfico aparece por gráfico enquanto a consulta não volta", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string | URL | Request) =>
        String(url).includes("/indicadores/ranking")
          ? new Promise<Response>(() => undefined)
          : respostaDeApi(url),
      ),
    );
    renderizar("/");
    await waitFor(() =>
      expect(document.querySelectorAll("[data-esqueleto='grafico']").length).toBeGreaterThan(0),
    );
  });
});
describe("estado de erro com nova tentativa", () => {
  it("falha de carga mostra o alerta com a mensagem da API e recarrega ao clicar", async () => {
    let falhar = true;
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string | URL | Request) => {
        if (String(url).includes("/api/v1/prioridades") && falhar) {
          return Promise.resolve(resposta(503, { detail: "Dados indisponíveis no momento." }));
        }
        return respostaDeApi(url);
      }),
    );
    renderizar("/prioridades");
    const alerta = await screen.findByRole("alert");
    expect(alerta).toHaveTextContent("Dados indisponíveis no momento.");
    falhar = false;
    fireEvent.click(within(alerta).getByRole("button", { name: "Tentar de novo" }));
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
    expect(await screen.findByText("Casos")).toBeInTheDocument();
  });
});
describe("estado ausente", () => {
  it("UF desconhecida mostra o estado ausente e o caminho de volta", async () => {
    renderizar("/uf/XX");
    const ausente = await screen.findByText("Não encontramos a UF XX");
    const caixa = ausente.closest("[data-estado='ausente']") as HTMLElement;
    expect(within(caixa).getByRole("link", { name: "Ir para o Panorama" })).toHaveAttribute("href", expect.stringMatching(/^\/(\?|$)/));
    expect(screen.queryByRole("alert")).toBeNull();
  });
  it("município inexistente (404 da API) mostra o estado ausente, não o alerta", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string | URL | Request) =>
        String(url).includes("/indicadores/panorama")
          ? Promise.resolve(resposta(404, { detail: "Território «municipio:9999999» não encontrado." }))
          : respostaDeApi(url),
      ),
    );
    renderizar("/municipio/9999999");
    expect(await screen.findByText("Não encontramos o município 9999999")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
describe("404 e error boundary", () => {
  it("rota desconhecida mostra a página amigável dentro da casca, com a metodologia", async () => {
    renderizar("/nao-existe");
    expect(await screen.findByRole("heading", { level: 1, name: "Não encontramos esta página" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ir para o Panorama" })).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Metodologia" }).length).toBeGreaterThan(0);
    expect(screen.queryByLabelText("Ano")).toBeNull();
    expect(document.querySelector("nav[aria-label='Principal'] [aria-current='page']")).toBeNull();
  });
  it("erro de renderização cai no boundary global e Tentar de novo remonta a tela", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    let quebrar = true;
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string | URL | Request) =>
        String(url).includes("/api/v1/metodologia") && quebrar
          ? Promise.resolve(resposta(200, { versao: 1 }))
          : respostaDeApi(url),
      ),
    );
    renderizar("/metodologia");
    expect(await screen.findByRole("heading", { level: 1, name: "Esta tela não conseguiu abrir" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ir para o Panorama" })).toBeInTheDocument();
    quebrar = false;
    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(await screen.findByRole("heading", { level: 1, name: /De onde vêm os dados/ })).toBeInTheDocument();
    vi.restoreAllMocks();
  });
});
describe("metodologia", () => {
  it("lista fontes por grupo, limitações sem referências internas e fichas com âncora", async () => {
    renderizar("/metodologia");
    expect(await screen.findByRole("heading", { level: 2, name: "Fontes e licenças" })).toBeInTheDocument();
    const cepea = document.querySelector("[data-fonte='cepea_esalq']") as HTMLElement;
    expect(cepea).toHaveTextContent("Não usada no app");
    expect(cepea).toHaveTextContent("Creative Commons Atribuição-NãoComercial (CC BY-NC).");
    const yahoo = document.querySelector("[data-fonte='yahoo']") as HTMLElement;
    expect(yahoo).toHaveTextContent("Fonte não oficial");
    expect(screen.getByRole("heading", { level: 3, name: "Zero registrado não é o mesmo que dado não divulgado" })).toBeInTheDocument();
    expect(screen.queryByText(/ADR/)).toBeNull();
    expect(document.getElementById("produtividade_ponderada")).toHaveAttribute("data-indicador", "produtividade_ponderada");
    expect(document.getElementById("acucar_em_reais")).not.toBeNull();
    expect(document.getElementById("fontes")).not.toBeNull();
    expect(document.getElementById("limitacoes")).not.toBeNull();
    const atualizacao = document.querySelector("[data-atualizacao]") as HTMLElement;
    expect(atualizacao).toHaveTextContent("até 2023");
    expect(atualizacao).toHaveTextContent("Última coleta nas fontes01/12/2026");
    expect(atualizacao).toHaveTextContent("Dados preparados para o app em02/12/2026");
    const grupos = Array.from(document.querySelectorAll("section[id^='grupo-']")).map(
      (grupo) => grupo.querySelector("h3")?.textContent,
    );
    expect(grupos).toEqual(["Produção e área", "Preços e câmbio"]);
    const ordem = Array.from(document.querySelectorAll("[data-fonte]")).map((ficha) =>
      ficha.getAttribute("data-fonte"),
    );
    expect(ordem).toEqual(["ibge_pam_1612", "yahoo", "cepea_esalq"]);
    expect(screen.queryByRole("alert")).toBeNull();
  });
  it("falha da API mostra o erro com nova tentativa", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string | URL | Request) =>
        String(url).includes("/api/v1/metodologia")
          ? Promise.resolve(resposta(503, { detail: "Dados indisponíveis no momento." }))
          : respostaDeApi(url),
      ),
    );
    renderizar("/metodologia");
    const alerta = await screen.findByRole("alert");
    expect(within(alerta).getByRole("button", { name: "Tentar de novo" })).toBeInTheDocument();
  });
});
describe("metodologia em todas as telas", () => {
  it.each(Object.entries(CAMINHOS).filter(([rota]) => rota !== "metodologia"))(
    "%s tem o botão da metodologia e um link de definição por indicador",
    async (rota, caminho) => {
      renderizar(caminho);
      const bloco = await screen.findByRole("region", { name: "Definições dos indicadores desta tela" });
      const links = within(bloco).getAllByRole("link");
      const ids = INDICADORES_POR_ROTA[rota as keyof typeof INDICADORES_POR_ROTA];
      for (const id of ids) {
        const link = within(bloco).getByRole("link", { name: NOME_DO_INDICADOR[id] });
        expect(link.getAttribute("href")).toMatch(new RegExp(`^/metodologia(\\?.*)?#${id}$`));
      }
      expect(links).toHaveLength(ids.length + 2);
      const rodape = screen.getByRole("contentinfo");
      expect(within(rodape).getByRole("link", { name: "Metodologia" })).toHaveAttribute("href", expect.stringMatching(/^\/metodologia/));
    },
  );
  it("o link da definição abre a metodologia na âncora do indicador", async () => {
    const router = renderizar("/uf/PB");
    const bloco = await screen.findByRole("region", { name: "Definições dos indicadores desta tela" });
    fireEvent.click(within(bloco).getByRole("link", { name: "Produtividade ponderada pela área" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/metodologia"));
    expect(router.state.location.hash).toBe("produtividade_ponderada");
    expect(await screen.findByRole("heading", { level: 3, name: "Produtividade ponderada pela área" })).toBeInTheDocument();
  });
});
