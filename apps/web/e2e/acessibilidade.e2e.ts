import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const ROTAS = [
  "/",
  "/uf/PB",
  "/uf/PE",
  "/microrregiao/25021",
  "/municipios",
  "/municipio/2504900",
  "/mercado",
  "/cenarios",
  "/prioridades",
  "/metodologia",
  "/rota-que-nao-existe",
];

async function aguardar(page: Page) {
  await expect(page.locator("h1").first()).toBeVisible();
  await expect(page.getByText("Carregando").first()).toHaveCount(0, { timeout: 15_000 });
  await page.waitForLoadState("networkidle");
}

async function graves(page: Page) {
  const resultado = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
    .analyze();
  return resultado.violations
    .filter((violacao) => violacao.impact === "critical" || violacao.impact === "serious")
    .map((violacao) => ({
      regra: violacao.id,
      impacto: violacao.impact,
      alvos: violacao.nodes.slice(0, 4).map((no) => no.target.join(" ")),
    }));
}

async function abrirTudo(page: Page) {
  for (let rodada = 0; rodada < 3; rodada += 1) {
    await page.evaluate(() => {
      document.querySelectorAll("details").forEach((no) => no.setAttribute("open", ""));
    });
    await page.waitForLoadState("networkidle");
    await expect(page.getByText("Carregando").first()).toHaveCount(0, { timeout: 15_000 });
  }
}

for (const rota of ROTAS) {
  test(`axe sem violações críticas ou sérias em ${rota}`, async ({ page }) => {
    await page.goto(rota);
    await aguardar(page);
    expect(await graves(page)).toEqual([]);
  });
  test(`axe sem violações críticas ou sérias em ${rota} com "Ver mais" aberto`, async ({ page }) => {
    await page.goto(rota);
    await aguardar(page);
    await abrirTudo(page);
    expect(await graves(page)).toEqual([]);
  });
}

test("axe no estado vazio de /municipios", async ({ page }) => {
  await page.goto("/municipios?area_min=900000");
  await aguardar(page);
  await expect(page.getByText("Nenhum registro atende a esta combinação de filtros")).toBeVisible();
  expect(await graves(page)).toEqual([]);
});

test("axe no estado de erro", async ({ page }) => {
  await page.route("**/api/v1/**", (rota) => rota.fulfill({ status: 500, body: "{}" }));
  await page.goto("/uf/PB");
  await expect(page.getByRole("button", { name: "Tentar de novo" }).first()).toBeVisible({
    timeout: 20_000,
  });
  expect(await graves(page)).toEqual([]);
});

test("axe no estado de UF inexistente", async ({ page }) => {
  await page.goto("/uf/XX");
  await expect(page.locator("h1").first()).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(await graves(page)).toEqual([]);
});
