import { expect, test, type Page } from "@playwright/test";

async function resumo(page: Page) {
  await expect(page.locator("[data-kpi]").first()).toBeVisible();
  await expect(page.locator(".leitura").first()).toBeVisible();
  return {
    kpis: await page.locator("[data-kpi]").allInnerTexts(),
    titulo: await page.locator("h1").innerText(),
    leitura: await page.locator(".leitura").allInnerTexts(),
    estado: await page.locator("[data-chave]").evaluateAll((itens) =>
      itens.map((item) => `${item.getAttribute("data-chave")}=${item.textContent}`),
    ),
    selo: await page.getByText(/^Cenário:/).allInnerTexts(),
    chips: await page.getByRole("list", { name: "Filtros ativos" }).allInnerTexts(),
  };
}

async function kpis(page: Page) {
  await expect(page.locator("[data-kpi]").first()).toBeVisible();
  return page.locator("[data-kpi]").allInnerTexts();
}

function parametros(url: string) {
  return new URL(url).searchParams;
}

test("o link copiado reabre a mesma visão em um contexto limpo", async ({ page, context, browser }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/uf/PB?ano=2021&ref=grupo&meta=65");
  const original = await resumo(page);
  await page.getByRole("button", { name: "Copiar link" }).click();
  await expect(page.getByText("Link copiado")).toBeVisible();
  const copiado = await page.evaluate(() => navigator.clipboard.readText());
  const doEndereco = page.url();

  const buscaCopiada = parametros(copiado);
  expect(new URL(copiado).pathname).toBe("/uf/PB");
  expect(buscaCopiada.has("ref")).toBe(false);
  expect(buscaCopiada.get("ano")).toBe("2021");
  expect(buscaCopiada.get("meta")).toBe("65");

  for (const url of [copiado, doEndereco]) {
    const limpo = await browser.newContext();
    const outra = await limpo.newPage();
    await outra.goto(url);
    expect(await resumo(outra)).toEqual(original);
    await limpo.close();
  }
});

test("navegar Panorama, UF e microrregião e voltar restaura os filtros", async ({ page, request }) => {
  const territorios = await request.get("/api/v1/territorios?nivel=microrregiao&uf=PB");
  const lista = (await territorios.json()).territorios as { territorio_id: string }[];
  expect(lista.map((item) => item.territorio_id)).toContain("microrregiao:25021");
  const panorama = await request.get("/api/v1/indicadores/panorama?territorio=microrregiao:25021&ano=2021");
  const valor = (await panorama.json()).indicadores.find(
    (item: { id: string }) => item.id === "produtividade_ponderada",
  ).valor;
  expect(valor).not.toBeNull();

  await page.goto("/?ano=2021&ref=participacao");
  const panoramaKpis = await kpis(page);
  await page.getByRole("link", { name: "Ver a Paraíba" }).click();
  await expect(page).toHaveURL(/\/uf\/PB\?/);
  expect(parametros(page.url()).get("ano")).toBe("2021");
  expect(parametros(page.url()).get("ref")).toBe("participacao");
  const ufKpis = await kpis(page);

  await page.getByRole("link", { name: "Microrregião de Sapé" }).click();
  await expect(page).toHaveURL(/\/microrregiao\/25021\?/);
  expect(parametros(page.url()).get("ano")).toBe("2021");
  expect(parametros(page.url()).get("ref")).toBe("participacao");
  const microKpis = await kpis(page);
  expect(microKpis.join(" ")).toContain("57,06");

  await page.goBack();
  await expect(page).toHaveURL(/\/uf\/PB\?/);
  expect(parametros(page.url()).get("ano")).toBe("2021");
  expect(parametros(page.url()).get("ref")).toBe("participacao");
  expect(await kpis(page)).toEqual(ufKpis);

  await page.goBack();
  await expect(page).toHaveURL(/\/\?/);
  expect(parametros(page.url()).get("ano")).toBe("2021");
  expect(parametros(page.url()).get("ref")).toBe("participacao");
  expect(await kpis(page)).toEqual(panoramaKpis);
});

test("trocar o ano pelo seletor atualiza a URL e o KPI", async ({ page }) => {
  await page.goto("/uf/PB?ano=2021");
  const antes = await kpis(page);
  await page.getByLabel("Ano", { exact: true }).selectOption("2022");
  await expect(page).toHaveURL(/ano=2022/);
  await expect.poll(() => kpis(page)).not.toEqual(antes);
  await expect(page.locator("h1")).toContainText("2022");
});

test("parâmetros inválidos mostram o aviso e o link copiado sai limpo", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/uf/PB?ano=abc&ref=zzz&meta=-3");
  await expect(page.getByRole("status").filter({ hasText: "Ajustamos o parâmetro" }).first()).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(page.locator("[data-kpi]").first()).toBeVisible();
  await page.getByRole("button", { name: "Copiar link" }).click();
  await expect(page.getByText("Link copiado")).toBeVisible();
  const copiado = await page.evaluate(() => navigator.clipboard.readText());
  expect(new URL(copiado).pathname).toBe("/uf/PB");
  expect(new URL(copiado).search).toBe("");
});
