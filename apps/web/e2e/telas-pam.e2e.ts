import { expect, test } from "@playwright/test";
test("o panorama bate com a API e a auditoria: PB, SP, GO e DF em 2023", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("h1")).toHaveText(
    "Paraíba em 2023: produtividade 3,4% acima da média das UFs de porte parecido",
  );
  const kpis = (await page.locator("[data-kpi]").allInnerTexts()).join(" | ");
  expect(kpis).toContain("64,69 t/ha");
  expect(kpis).toContain("+3,41 %");
  expect(kpis).toContain("-16,96 %");
  expect(kpis).toContain("0,90 %");
  const titulo = page.getByRole("heading", {
    level: 2,
    name: "Qual é a produtividade de cada UF em relação à média nacional?",
  });
  const figura = titulo.locator("xpath=ancestor::figure");
  await expect(figura.getByText("Cor das barras")).toBeVisible();
  await expect(figura.getByText("acima da média nacional ponderada", { exact: true })).toBeVisible();
  await expect(figura.getByText("abaixo da média nacional ponderada", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Janela", { exact: true })).toHaveCount(0);
  await expect(figura.getByText("Média nacional ponderada: 77,90 t/ha")).toBeVisible();
  await expect(
    figura.locator("svg title").filter({
      hasText: "Goiás: 83,41 t/ha; 5,51 t/ha acima da média nacional ponderada",
    }),
  ).toHaveCount(1);
  await figura.getByText("Ver como tabela").click();
  await expect(figura.getByRole("row", { name: /Distrito Federal/ })).toContainText(
    "85,00 t/ha; 7,10 t/ha acima da média nacional ponderada",
  );
  await expect(figura.getByRole("row", { name: /Goiás/ })).toContainText(
    "83,41 t/ha; 5,51 t/ha acima da média nacional ponderada",
  );
  await expect(figura.getByRole("row", { name: /São Paulo/ })).toContainText(
    "80,07 t/ha; 2,17 t/ha acima da média nacional ponderada",
  );
  await expect(figura.getByRole("row", { name: /Paraíba/ })).toContainText(
    "64,69 t/ha; 13,21 t/ha abaixo da média nacional ponderada",
  );
});
test("trocar a referência muda o resumo, mas não a medida do gráfico", async ({ page }) => {
  await page.goto("/");
  const pergunta = page.getByRole("heading", {
    level: 2,
    name: "Qual é a produtividade de cada UF em relação à média nacional?",
  });
  await expect(pergunta).toBeVisible();
  await page.getByLabel("Referência", { exact: true }).selectOption("selecao");
  await expect(page.locator("h1")).toContainText("17,0% abaixo da média das UFs com dados");
  await expect(pergunta).toBeVisible();
});
test("trocar o indicador muda a tabela de pares, mas mantém o gráfico de produtividade", async ({
  page,
}) => {
  await page.goto("/");
  const pergunta = page.getByRole("heading", {
    level: 2,
    name: "Qual é a produtividade de cada UF em relação à média nacional?",
  });
  await page.getByLabel("Indicador", { exact: true }).selectOption("participacao");
  await expect(
    page.getByRole("heading", { level: 2, name: "Pares do mesmo porte: participação na produção" }),
  ).toBeVisible();
  await expect(pergunta).toBeVisible();
});
test("o porte não inclui a Paraíba fora do recorte", async ({ page }) => {
  await page.goto("/?tier=grande");
  const figura = page
    .getByRole("heading", { level: 2, name: /Qual é a produtividade/ })
    .locator("xpath=ancestor::figure");
  await expect(figura.getByText(/A Paraíba não pertence ao porte selecionado/)).toBeVisible();
  await figura.getByText("Ver como tabela").click();
  await expect(figura.getByRole("row", { name: /São Paulo/ })).toBeVisible();
  await expect(figura.getByRole("row", { name: /Paraíba/ })).toHaveCount(0);
});
test("a tabela equivalente abre a UF por teclado e preserva o recorte", async ({ page }) => {
  await page.goto("/?ano=2021&ref=selecao&janela=5");
  const figura = page
    .getByRole("heading", { level: 2, name: /Qual é a produtividade/ })
    .locator("xpath=ancestor::figure");
  await figura.getByText("Ver como tabela").click();
  const abrir = figura.getByRole("button", { name: "Abrir São Paulo" });
  await abrir.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/uf\/SP\?/);
  const busca = new URL(page.url()).searchParams;
  expect(busca.get("ano")).toBe("2021");
  expect(busca.get("ref")).toBe("selecao");
  expect(busca.get("janela")).toBe("5");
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
