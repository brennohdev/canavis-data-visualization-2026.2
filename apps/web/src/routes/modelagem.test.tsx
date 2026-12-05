import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { criarRouter } from "@/router";
import { respostaDeApi, sensibilidadeMix } from "@/test/api-falsa";
import { achadosProibidos, textoVisivel } from "@/test/termos-proibidos";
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
function resposta(corpo: unknown) {
  return Promise.resolve(
    new Response(JSON.stringify(corpo), { status: 200, headers: { "Content-Type": "application/json" } }),
  );
}
function fetchCom(sensibilidade: unknown) {
  return vi.fn((url: string | URL | Request) =>
    String(url).includes("/indicadores/sensibilidade-mix") ? resposta(sensibilidade) : respostaDeApi(url),
  );
}
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
async function grafico(nome: RegExp) {
  const titulo = await screen.findByRole("heading", { level: 2, name: nome });
  const figura = titulo.closest("figure");
  if (figura === null) throw new Error("gráfico sem figure");
  return { figura, ...within(figura) };
}
describe("sensibilidade do mix ao preço, em /uf/PB", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn(respostaDeApi));
  });
  it("fica recolhida e só consulta a API ao abrir", async () => {
    const fetchMock = fetchCom(sensibilidadeMix());
    vi.stubGlobal("fetch", fetchMock);
    renderizar("/uf/PB");
    await screen.findByText("Preço do açúcar e fatia de açúcar");
    const chamadas = () =>
      fetchMock.mock.calls.filter(([url]) => String(url).includes("sensibilidade-mix")).length;
    expect(chamadas()).toBe(0);
    await abrirVerMais(/Preço do açúcar e fatia de açúcar/);
    await grafico(/A fatia de açúcar da Paraíba sobe quando o açúcar vale mais em reais\?/);
    expect(chamadas()).toBe(1);
  });
  it("mostra o gráfico com fonte, tabela e a leitura nula escrita sem jargão", async () => {
    renderizar("/uf/PB");
    await abrirVerMais(/Preço do açúcar e fatia de açúcar/);
    const g = await grafico(/A fatia de açúcar da Paraíba sobe quando o açúcar vale mais em reais\?/);
    expect(g.getByRole("img", { name: /21 safras da Paraíba, de 2005\/06 a 2025\/26.*sem relação clara/ })).toBeInTheDocument();
    expect(g.getByText(/Banco Mundial.*CC BY 4\.0.*Banco Central/)).toBeInTheDocument();
    expect(g.getByText("Ver como tabela")).toBeInTheDocument();
    expect(g.getAllByRole("row")).toHaveLength(22);
    expect(g.getByRole("columnheader", { name: "Preço do açúcar (R$/t)" })).toBeInTheDocument();
    const diz = await screen.findByRole("heading", { level: 3, name: "O que isto diz" });
    const naoDiz = await screen.findAllByRole("heading", { level: 3, name: "O que isto não diz" });
    expect(naoDiz.length).toBeGreaterThanOrEqual(1);
    const secao = diz.closest("section") as HTMLElement;
    expect(secao).toHaveTextContent("Não encontramos relação clara entre o preço do açúcar em reais");
    expect(secao).toHaveTextContent("a margem de incerteza vai de -4,0 a 6,1 pontos percentuais");
    const blocoNaoDiz = naoDiz[naoDiz.length - 1]?.closest("section") as HTMLElement;
    expect(blocoNaoDiz).toHaveTextContent("Ausência de sinal não é prova de ausência de efeito");
    expect(blocoNaoDiz).toHaveTextContent("Não é previsão");
    expect(blocoNaoDiz).toHaveTextContent("Não diz qual mix escolher");
  });
  it("resultado positivo não afirma causa", async () => {
    vi.stubGlobal("fetch", fetchCom(sensibilidadeMix("positiva")));
    renderizar("/uf/PB");
    await abrirVerMais(/Preço do açúcar e fatia de açúcar/);
    await grafico(/A fatia de açúcar da Paraíba sobe/);
    await waitFor(() => expect(screen.getByText(/tendeu a ser maior/)).toBeInTheDocument());
    expect(screen.getByText(/Não diz que o preço causa a mudança no mix/)).toBeInTheDocument();
  });
  it("com o mercado fora do ar, explica sem inventar resultado", async () => {
    vi.stubGlobal("fetch", fetchCom(sensibilidadeMix("sem_relacao_clara", "mercado_indisponivel")));
    renderizar("/uf/PB");
    await abrirVerMais(/Preço do açúcar e fatia de açúcar/);
    expect(await screen.findByText(/estão fora do ar neste momento/)).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 2, name: /A fatia de açúcar da Paraíba sobe/ })).toBeNull();
  });
  it("com poucas safras, diz que não há base", async () => {
    vi.stubGlobal("fetch", fetchCom(sensibilidadeMix("sem_relacao_clara", "dados_insuficientes")));
    renderizar("/uf/PB");
    await abrirVerMais(/Preço do açúcar e fatia de açúcar/);
    expect(await screen.findByText(/Não há safras suficientes/)).toBeInTheDocument();
  });
  it("não aparece para outra UF", async () => {
    renderizar("/uf/SP");
    await screen.findByRole("heading", { level: 1 });
    expect(screen.queryByText("Preço do açúcar e fatia de açúcar")).toBeNull();
  });
  it("o texto aberto passa na lista de termos proibidos", async () => {
    renderizar("/uf/PB");
    await abrirVerMais(/Preço do açúcar e fatia de açúcar/);
    await abrirVerMais(/Microrregiões em quadros pequenos/);
    await grafico(/A fatia de açúcar da Paraíba sobe/);
    await grafico(/ganham ou perdem de forma consistente/);
    expect(achadosProibidos(textoVisivel(document))).toEqual([]);
  });
});
describe("tendência das microrregiões", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn(respostaDeApi));
  });
  it("os quadros trazem o resumo, a tabela com a margem e o que a tendência não diz", async () => {
    renderizar("/uf/PB");
    await abrirVerMais(/Microrregiões em quadros pequenos/);
    const g = await grafico(/ganham ou perdem de forma consistente/);
    await waitFor(() => expect(g.getByRole("row", { name: /Sapé/ })).toBeInTheDocument());
    expect(g.getByRole("columnheader", { name: "Variação por ano e margem de incerteza" })).toBeInTheDocument();
    expect(g.getByRole("row", { name: /Sapé/ })).toHaveTextContent(
      "0,8 t/ha por ano (de 0,2 a 1,4 t/ha). Um ou dois anos fora do padrão podem estar puxando este resultado.",
    );
    expect(await screen.findByText(/Nos últimos 10 anos, 1 sobe, 1 fica estável e nenhuma cai/)).toBeInTheDocument();
    expect(screen.getByText(/O CanaVis não faz previsão/)).toBeInTheDocument();
  });
  it("a microrregião lê a própria tendência com margem de incerteza e avisos", async () => {
    renderizar("/microrregiao/25021");
    const frase = await screen.findByText(/Sobe cerca de 0,8 t\/ha por ano\. A margem de incerteza vai de 0,2 a 1,4 t\/ha\./);
    expect(frase).toBeInTheDocument();
    expect(screen.getByText(/Um ou dois anos fora do padrão/)).toBeInTheDocument();
    expect(screen.getByText(/Sem o último ano \(2023\)/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: "O que isto não diz" })).toBeInTheDocument();
  });
  it("a janela da barra de filtros chega à consulta da tendência", async () => {
    const fetchMock = vi.fn(respostaDeApi);
    vi.stubGlobal("fetch", fetchMock);
    renderizar("/microrregiao/25021?janela=5");
    await screen.findByText(/Sobe cerca de/);
    expect(
      fetchMock.mock.calls.some(([url]) => String(url).includes("/indicadores/tendencias?nivel=microrregiao&uf=PB&janela=5")),
    ).toBe(true);
  });
});
