import { expect, test, type Page } from "@playwright/test";
async function resumo(page: Page) {
  await expect(page.getByRole("list", { name: "Fontes de mercado" })).toBeVisible();
  await expect(page.getByText("Ver como tabela").first()).toBeVisible();
  await expect(page.locator("h1")).not.toHaveText("Mercado internacional do açúcar");
  return {
    titulo: await page.locator("h1").innerText(),
    graficos: await page.locator("figure h2").allInnerTexts(),
    fontes: await page
      .locator("[data-fonte]")
      .evaluateAll((itens) =>
        itens.map((item) => `${item.getAttribute("data-fonte")}=${item.getAttribute("data-estado")}`),
      ),
    selos: await page.locator("[data-fonte] span.border").allInnerTexts(),
    periodo: await page.getByRole("radiogroup", { name: "Período" }).getByRole("radio", { checked: true }).inputValue(),
  };
}
test("o link copiado de /mercado com período reabre igual e mostra o selo das fontes", async ({
  page,
  context,
  browser,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/mercado?periodo=5a");
  const original = await resumo(page);
  expect(original.periodo).toBe("5a");
  expect(original.graficos.length).toBeGreaterThanOrEqual(4);
  expect(original.fontes.length).toBeGreaterThanOrEqual(4);
  for (const selo of original.selos) expect(selo).toMatch(/Ao vivo|Cópia salva|Fora do ar/);
  await expect(page.getByText(/\d+ dias? de atraso/).first()).toBeVisible();
  await page.getByRole("button", { name: "Copiar link" }).click();
  await expect(page.getByText("Link copiado")).toBeVisible();
  const copiado = await page.evaluate(() => navigator.clipboard.readText());
  expect(new URL(copiado).pathname).toBe("/mercado");
  expect(new URL(copiado).searchParams.get("periodo")).toBe("5a");
  for (const url of [copiado, page.url()]) {
    const limpo = await browser.newContext();
    const outra = await limpo.newPage();
    await outra.goto(url);
    expect(await resumo(outra)).toEqual(original);
    await limpo.close();
  }
});
test("o período padrão não vai para o link copiado e a tabela equivalente abre", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/mercado?periodo=12m");
  await resumo(page);
  await page.getByRole("button", { name: "Copiar link" }).click();
  await expect(page.getByText("Link copiado")).toBeVisible();
  const copiado = await page.evaluate(() => navigator.clipboard.readText());
  expect(new URL(copiado).search).toBe("");
  await page.getByText("Ver como tabela").first().click();
  await expect(page.getByRole("table").first()).toBeVisible();
});
