import { expect, test } from "@playwright/test";
test("o panorama bate com a API e a auditoria: PB 2023", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("h1")).toHaveText(
    "Paraíba em 2023: produtividade 3,4% acima da média das UFs de porte parecido",
  );
  const kpis = (await page.locator("[data-kpi]").allInnerTexts()).join(" | ");
  expect(kpis).toContain("64,69 t/ha");
  expect(kpis).toContain("+3,41 %");
  expect(kpis).toContain("-16,96 %");
  expect(kpis).toContain("0,90 %");
});
test("trocar a referência muda o título e a medida do gráfico", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Referência").selectOption("selecao");
  await expect(page.locator("h1")).toContainText("17,0% abaixo da média das UFs com dados");
  await expect(page.getByRole("heading", { level: 2, name: /acima ou abaixo da média das UFs com dados/ })).toBeVisible();
});
test("clique em barra de UF abre /uf/:sigla mantendo ano, ref e janela", async ({ page }) => {
  await page.goto("/?ano=2021&ref=selecao&janela=5");
  await expect(page.locator(".linhas-clicaveis rect").first()).toBeAttached();
  await page.locator(".linhas-clicaveis rect").first().click();
  await expect(page).toHaveURL(/\/uf\/[A-Z]{2}\?/);
  const busca = new URL(page.url()).searchParams;
  expect(busca.get("ano")).toBe("2021");
  expect(busca.get("ref")).toBe("selecao");
  expect(busca.get("janela")).toBe("5");
});
test("/municipios mostra 82 de 223 e ordena por área", async ({ page }) => {
  await page.goto("/municipios");
  await expect(page.locator("h1")).toHaveText("82 de 223 municípios produzem cana na Paraíba em 2023");
  await expect(page.getByLabel("Ordem")).toHaveValue("area");
  await expect(page.getByText("Valores municipais tendem a se repetir; use a área para comparar municípios.")).toBeVisible();
  const primeira = page.locator("tbody tr").first();
  await expect(primeira).toContainText("Pedras de Fogo");
  await expect(page.getByText(/fornecedores/i)).toHaveCount(0);
});
test("micro filtra os municípios pela microrregião da URL", async ({ page }) => {
  await page.goto("/municipios?micro=25021");
  await expect(page.locator("h1")).toContainText("na microrregião de Sapé");
  const tabela = page.getByRole("table", { name: /Municípios da Paraíba/ });
  await expect(tabela.getByRole("row")).toHaveCount(10);
});
test("o suprimido aparece hachurado como sem informação e o zero registrado como zero", async ({ page }) => {
  await page.goto("/municipios?pagina=12");
  const tabela = page.getByRole("table", { name: /Municípios da Paraíba/ });
  const suprimido = tabela.getByRole("row", { name: /Dado não divulgado/ });
  await expect(suprimido).toHaveCount(1);
  await expect(suprimido.locator(".hachura-ausente")).toBeAttached();
  await expect(suprimido).toContainText("dado ausente");
  const zero = tabela.getByRole("row", { name: /Sem produção/ }).first();
  await expect(zero.getByRole("cell").first()).toHaveText("0");
});
