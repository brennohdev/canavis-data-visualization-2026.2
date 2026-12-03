import { expect, test, type Page } from "@playwright/test";

async function bloquearRedeExterna(page: Page): Promise<string[]> {
  const bloqueadas: string[] = [];
  await page.route(
    (url) => url.hostname !== "127.0.0.1",
    (rota) => {
      bloqueadas.push(rota.request().url());
      return rota.abort();
    },
  );
  return bloqueadas;
}

test("o mapa das UFs aparece sem nenhuma rede externa e pinta 27 áreas", async ({ page }) => {
  const bloqueadas = await bloquearRedeExterna(page);
  await page.goto("/");
  const mapa = page.locator("figure", { hasText: "Onde a Paraíba está no mapa?" });
  await expect(mapa.locator(".areas-clicaveis path")).toHaveCount(27);
  await expect(mapa.getByRole("img", { name: /Mapa do Brasil por UF/ })).toBeVisible();
  await expect(mapa.getByText("Produtividade (t/ha)").first()).toBeVisible();
  await expect(mapa).toContainText("Malhas Territoriais");
  await expect(mapa.getByRole("listitem").filter({ hasText: "sem produção de cana" })).toBeVisible();
  await expect(mapa.getByRole("listitem").filter({ hasText: "sem informação" })).toBeVisible();
  expect(bloqueadas).toEqual([]);
});

test("clicar numa UF do mapa abre o detalhe e mantém o ano", async ({ page }) => {
  await page.goto("/?ano=2021");
  const areas = page.locator("figure", { hasText: "Onde a Paraíba está no mapa?" }).locator(".areas-clicaveis path");
  await expect(areas).toHaveCount(27);
  await areas.first().click();
  await expect(page).toHaveURL(/\/uf\/[A-Z]{2}\?ano=2021/);
});

test("a tabela equivalente do mapa é a alternativa por teclado", async ({ page }) => {
  await page.goto("/");
  const mapa = page.locator("figure", { hasText: "Onde a Paraíba está no mapa?" });
  await mapa.getByText("Ver como tabela").click();
  const botao = mapa.getByRole("button", { name: "Abrir Pernambuco" });
  await botao.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/uf\/PE/);
});

test("/uf/PB mostra mapa e inclinação à vista e os quadros dentro de Ver mais", async ({ page }) => {
  const bloqueadas = await bloquearRedeExterna(page);
  await page.goto("/uf/PB");
  const mapa = page.locator("figure", { hasText: "Onde ficam as microrregiões mais produtivas da Paraíba?" });
  await expect(mapa.locator(".areas-clicaveis path")).toHaveCount(23);
  await expect(mapa.getByRole("listitem").filter({ hasText: "sem produção de cana" })).toBeVisible();
  await expect(mapa.getByRole("listitem").filter({ hasText: "sem informação" })).toBeVisible();
  await expect(mapa.locator('g[fill="var(--color-sem-producao)"] path').first()).toBeAttached();
  await mapa.getByText("Ver como tabela").click();
  await expect(mapa.getByRole("row", { name: /Sapé/ })).toContainText("t/ha");
  await expect(mapa.getByRole("row", { name: /Umbuzeiro/ })).toContainText("sem produção de cana");
  await expect(mapa.locator("svg text")).toHaveCount(5);

  const slope = page.locator("figure", { hasText: "Quem ganhou ou perdeu posição desde 2013?" });
  await expect(slope.locator('g[aria-label="link"] path').first()).toBeAttached();
  await expect(slope).toContainText("divisão exploratória");
  await slope.getByText("Ver como tabela").click();
  await expect(slope.getByRole("row", { name: /Paraíba/ })).toContainText(/º/);

  await expect(page.locator("figure")).toHaveCount(3);
  await expect(page.getByRole("heading", { level: 2, name: /ganham ou perdem de forma consistente/ })).toHaveCount(0);
  const mais = page.locator("details", { hasText: "Microrregiões em quadros pequenos" }).first();
  await mais.locator("summary").click();
  const quadros = page.locator("figure", { hasText: "Quais microrregiões ganham ou perdem de forma consistente?" });
  await expect(quadros.locator("svg").first()).toContainText(/sobe|estável|cai/);
  await quadros.getByText("Ver como tabela").click();
  await expect(quadros.getByRole("row", { name: /Sapé/ })).toContainText(/sobe|estável|cai|sem estimativa/);
  expect(bloqueadas).toEqual([]);
});

test("clicar numa microrregião do mapa abre a microrregião", async ({ page }) => {
  await page.goto("/uf/PB?ano=2021");
  const mapa = page.locator("figure", { hasText: "Onde ficam as microrregiões mais produtivas da Paraíba?" });
  await expect(mapa.locator(".areas-clicaveis path")).toHaveCount(23);
  await mapa.getByText("Ver como tabela").click();
  await mapa.getByRole("button", { name: "Abrir Sapé" }).click();
  await expect(page).toHaveURL(/\/microrregiao\/25021\?ano=2021/);
});
test("abrir Ver mais mede o gráfico na largura da seção e só então busca as séries", async ({ page }) => {
  const series: string[] = [];
  page.on("request", (pedido) => {
    if (pedido.url().includes("/indicadores/serie")) series.push(pedido.url());
  });
  await page.goto("/uf/PB");
  await expect(page.locator("figure")).toHaveCount(3);
  const antes = series.length;
  await page.locator("details", { hasText: "Microrregiões em barras" }).first().locator("summary").click();
  const barras = page.locator("figure", { hasText: "maior produtividade" });
  await expect(barras.locator("svg").first()).toBeVisible();
  const caixa = await barras.locator('div[role="img"]').boundingBox();
  const svg = await barras.locator("svg").first().boundingBox();
  expect(caixa?.width ?? 0).toBeGreaterThan(300);
  expect(Math.abs((svg?.width ?? 0) - (caixa?.width ?? 0))).toBeLessThan(4);
  expect(series.length).toBe(antes);
  await page.locator("details", { hasText: "Microrregiões em quadros pequenos" }).first().locator("summary").click();
  await expect(page.locator("figure", { hasText: "ganham ou perdem de forma consistente" })).toBeVisible();
  expect(series.length).toBeGreaterThan(antes);
});
test("Ver mais abre e fecha pelo teclado", async ({ page }) => {
  await page.goto("/uf/PB");
  const resumo = page.locator("summary", { hasText: "Tendência recente da Paraíba" });
  await resumo.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 2, name: /tendência dos últimos 10 anos/ })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 2, name: /tendência dos últimos 10 anos/ })).toBeHidden();
});
