import { expect, test, type Page } from "@playwright/test";
async function resumo(page: Page) {
  await expect(page.locator("[data-cartao='ativo']")).toHaveCount(2);
  return {
    titulo: await page.locator("h1").innerText(),
    selo: await page.locator("[data-cenario='ativo']").innerText(),
    leitura: await page.locator(".leitura").first().innerText(),
    cartoes: await page.locator("[data-cartao] h2").allInnerTexts(),
    valores: await page.locator("[data-valor]").allInnerTexts(),
  };
}
test("o cenário da URL reabre idêntico em outro contexto", async ({ page, browser }) => {
  const url = "/cenarios?meta=70&cambio=6.2&ice=15&ano=2022";
  await page.goto(url);
  const primeiro = await resumo(page);
  expect(primeiro.titulo).toContain("faltaram");
  expect(primeiro.selo).toContain("meta 70 t/ha");
  const outro = await browser.newContext({ baseURL: "http://127.0.0.1:7861" });
  const aba = await outro.newPage();
  await aba.goto(url);
  expect(await resumo(aba)).toEqual(primeiro);
  await outro.close();
});
test("mudar a meta muda o título e a leitura, não só o número", async ({ page }) => {
  await page.goto("/cenarios?meta=70");
  await expect(page.locator("h1")).toContainText("faltaram");
  const antes = await page.locator(".leitura").first().innerText();
  await page.getByLabel("Meta (t/ha)").fill("60");
  await expect(page).toHaveURL(/meta=60/);
  await expect(page.locator("h1")).toContainText("acima da meta de 60 t/ha");
  const depois = await page.locator(".leitura").first().innerText();
  expect(depois).not.toEqual(antes);
  expect(antes).toContain("faltaram");
  expect(depois).not.toContain("faltaram");
});
test("todo texto de açúcar em reais traz a ressalva não é previsão", async ({ page }) => {
  await page.goto("/cenarios?cambio=6");
  const secao = page.getByRole("region", { name: "Comparação: açúcar em reais" });
  await expect(secao.locator("[data-valor]")).toHaveCount(4);
  for (const cartao of await secao.locator("[data-cartao]").all()) {
    await expect(cartao).toContainText("não é previsão");
  }
});
test("voltar ao realizado limpa o cenário e mantém o ano", async ({ page }) => {
  await page.goto("/cenarios?meta=70&ano=2021");
  await page.getByRole("button", { name: "voltar ao realizado" }).click();
  await expect(page).toHaveURL(/\/cenarios\?ano=2021$/);
  await expect(page.locator("[data-cenario='ativo']")).toHaveCount(0);
});
test("/prioridades traz 3 casos com ação e a recusa por cobertura aparece quando a API recusa", async ({
  page,
}) => {
  await page.goto("/prioridades");
  await expect(page.locator("[data-prioridade]")).toHaveCount(3);
  await expect(page.getByText("Ação sugerida:")).toHaveCount(3);
  await page.route("**/api/v1/prioridades*", (rota) =>
    rota.fulfill({
      json: {
        itens: [
          {
            regra_id: "R12",
            funcao: "sugerir",
            texto: "Dados insuficientes para recomendar nesta combinação: cobertura histórica insuficiente.",
            severidade: "recusa",
            evidencias: { ano: 2023 },
            limitacoes: [],
          },
        ],
      },
    }),
  );
  await page.goto("/prioridades?ano=2020");
  await expect(page.locator("h1")).toContainText("sem base para recomendar casos");
  await expect(page.locator("[data-recusa='cobertura']")).toBeVisible();
  await expect(page.locator("[data-prioridade]")).toHaveCount(0);
});
