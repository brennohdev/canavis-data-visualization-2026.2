import { expect, test } from "@playwright/test";
test("estado vazio traz a sugestão do backend e remover o filtro devolve a tabela", async ({ page }) => {
  await page.goto("/municipios?area_min=999999");
  const vazio = page.locator("[data-estado='vazio']");
  await expect(vazio).toContainText("Nenhum registro atende a esta combinação de filtros");
  await expect(vazio).toContainText(/Sem a área mínima de .*, há 223 municípios\./);
  await expect(page.getByRole("table", { name: /Municípios da Paraíba/ })).toHaveCount(0);
  await vazio.getByRole("button", { name: "Remover a área mínima" }).click();
  await expect(page).not.toHaveURL(/area_min/);
  await expect(page.getByRole("table", { name: /Municípios da Paraíba/ })).toBeVisible();
  await expect(page.locator("[data-estado='vazio']")).toHaveCount(0);
});
test("endereço inexistente mostra o 404 amigável dentro da casca", async ({ page }) => {
  await page.goto("/nao-existe");
  await expect(page.getByRole("heading", { level: 1, name: "Não encontramos esta página" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: /principal/i })).toBeVisible();
  await page.getByRole("link", { name: "Ir para o Panorama" }).click();
  await expect(page.locator("h1")).toContainText("Paraíba em 2023");
});
test("UF desconhecida mostra o estado ausente, não um erro", async ({ page }) => {
  await page.goto("/uf/XX");
  await expect(page.getByText("Não encontramos a UF XX")).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
});
test("o link de definição de um indicador abre a metodologia na ficha dele", async ({ page }) => {
  await page.goto("/uf/PB");
  const bloco = page.getByRole("region", { name: "Definições dos indicadores desta tela" });
  await bloco.getByRole("link", { name: "Produtividade ponderada pela área" }).click();
  await expect(page).toHaveURL(/\/metodologia(\?.*)?#produtividade_ponderada$/);
  const ficha = page.locator("#produtividade_ponderada");
  await expect(ficha).toBeVisible();
  await expect(ficha).toContainText("soma da cana produzida (t) ÷ soma da área colhida (ha)");
  await expect(ficha).toBeInViewport();
});
test("a metodologia declara fontes, licenças e as limitações das decisões", async ({ page }) => {
  await page.goto("/metodologia");
  await expect(page.locator("[data-fonte='cepea_esalq']")).toContainText("fins não comerciais");
  await expect(page.locator("[data-fonte='yahoo']")).toContainText("Fonte não oficial");
  const zero = page.locator("[data-limitacao='zero-registrado-x-nao-divulgado']");
  await expect(zero).toContainText("140 municípios com zero registrado e 1 com dado não divulgado");
  await expect(zero).not.toContainText("ADR");
  await expect(page.locator("[data-limitacao='produtividade-municipal-poucos-valores']")).toContainText("13 valores distintos");
  await expect(page.locator("[data-limitacao='pam-2023']")).toBeVisible();
  await expect(page.locator("[data-limitacao='conab-estimativa']")).toContainText("estimativa");
  const quebra = page.locator("[data-limitacao='quebra-nao-confirmada']");
  await expect(quebra).toContainText("divisão exploratória");
  await expect(quebra).not.toContainText("ADR");
  const atualizacao = page.locator("[data-atualizacao]");
  await expect(atualizacao).toContainText("até 2023");
  await expect(atualizacao).toContainText(/Última coleta nas fontes\d{2}\/\d{2}\/\d{4}/);
  await expect(atualizacao).toContainText(/Dados preparados para o app em\d{2}\/\d{2}\/\d{4}/);
});
test("todas as telas têm o botão da metodologia no rodapé", async ({ page }) => {
  for (const caminho of ["/", "/uf/PB", "/microrregiao/25021", "/municipios", "/municipio/2507507", "/cenarios", "/mercado", "/prioridades"]) {
    await page.goto(caminho);
    await expect(page.getByRole("contentinfo").getByRole("link", { name: "Metodologia" })).toBeVisible();
  }
});
test("as fontes da metodologia vêm agrupadas por relevância, com a PAM primeiro", async ({ page }) => {
  await page.goto("/metodologia");
  await expect(page.locator("[data-fonte]").first()).toBeVisible();
  const grupos = await page.locator("section[id^='grupo-'] > h3").allTextContents();
  expect(grupos).toEqual(["Produção e área", "Preços e câmbio", "Mercado mundial", "Outras"]);
  const ordem = await page.locator("[data-fonte]").evaluateAll((fichas) =>
    fichas.map((ficha) => ficha.getAttribute("data-fonte")),
  );
  expect(ordem).toEqual([
    "ibge_pam_1612",
    "conab_cana",
    "bcb_sgs",
    "yahoo",
    "fred",
    "worldbank",
    "cepea_esalq",
    "usda_psd",
    "cftc",
    "anp_vendas_etanol",
  ]);
});
test("toda medida do mercado tem ficha própria na metodologia", async ({ page }) => {
  const medidas = [
    ["cambio_ptax", "Dólar PTAX (venda)"],
    ["preco_ice_acucar", "Açúcar nº 11 na bolsa ICE"],
    ["acucar_em_reais", "Açúcar em reais por tonelada"],
    ["posicao_liquida_cot", "Posição líquida dos fundos no açúcar"],
    ["balanco_acucar_paises", "Açúcar por país"],
  ] as const;
  for (const [id, nome] of medidas) {
    await page.goto("/mercado");
    const bloco = page.getByRole("region", { name: "Definições dos indicadores desta tela" });
    await bloco.getByRole("link", { name: nome }).click();
    await expect(page).toHaveURL(new RegExp(`#${id}$`));
    await expect(page.locator(`#${id}`)).toContainText(nome);
    await expect(page.locator(`#${id}`)).toContainText("Atualização do dado");
  }
});
