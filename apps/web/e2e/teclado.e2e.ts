import { expect, test, type Page } from "@playwright/test";
const ROTAS = [
  "/",
  "/uf/PB",
  "/microrregiao/25021",
  "/municipios",
  "/municipio/2504900",
  "/mercado",
  "/cenarios",
  "/prioridades",
  "/metodologia",
];
async function aguardar(page: Page) {
  await expect(page.locator("h1").first()).toBeVisible();
  await expect(page.getByText("Carregando").first()).toHaveCount(0, { timeout: 15_000 });
  await page.waitForLoadState("networkidle");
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
test("o primeiro Tab leva ao atalho para o conteúdo e Enter move o foco para a página", async ({ page }) => {
  await page.goto("/uf/PB");
  await aguardar(page);
  await page.keyboard.press("Tab");
  const atalho = page.getByRole("link", { name: "Ir para o conteúdo" });
  await expect(atalho).toBeFocused();
  await expect(atalho).toBeInViewport();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#conteudo$/);
  await page.keyboard.press("Tab");
  const dentro = await page.evaluate(
    () => document.querySelector("main#conteudo")?.contains(document.activeElement) ?? false,
  );
  expect(dentro).toBe(true);
});
for (const rota of ROTAS) {
  test(`todo elemento que recebe foco por teclado mostra um contorno visível em ${rota}`, async ({ page }) => {
    await page.goto(rota);
    await aguardar(page);
    await abrirTudo(page);
    const semContorno: string[] = [];
    let focados = 0;
    for (let passo = 0; passo < 400; passo += 1) {
      await page.keyboard.press("Tab");
      const lido = await page.evaluate(() => {
        const no = document.activeElement;
        if (no === null || no === document.body) return null;
        const estilo = getComputedStyle(no);
        const caixa = no.getBoundingClientRect();
        return {
          descricao: `${no.tagName.toLowerCase()} ${(no.textContent ?? no.getAttribute("aria-label") ?? "").trim().slice(0, 40)}`,
          largura: Number.parseFloat(estilo.outlineWidth),
          estilo: estilo.outlineStyle,
          tamanho: caixa.width * caixa.height,
          chave: `${no.tagName}:${caixa.x}:${caixa.y}`,
        };
      });
      if (lido === null) break;
      focados += 1;
      if (lido.tamanho > 0 && (lido.estilo === "none" || lido.largura < 2)) {
        semContorno.push(lido.descricao);
      }
    }
    expect(focados).toBeGreaterThan(5);
    expect(semContorno).toEqual([]);
  });
}
test("toda figura de gráfico tem a tabela equivalente, com linhas, em todas as telas", async ({ page }) => {
  const faltando: string[] = [];
  let total = 0;
  for (const rota of ["/", "/uf/PB", "/uf/PE", "/microrregiao/25021", "/municipios", "/municipio/2504900", "/mercado", "/cenarios"]) {
    await page.goto(rota);
    await aguardar(page);
    await abrirTudo(page);
    const figuras = await page.locator("figure").evaluateAll((nos) =>
      nos.map((no) => ({
        titulo: no.querySelector("h2")?.textContent ?? "(sem título)",
        resumo: no.querySelector("details > summary")?.textContent ?? "",
        linhas: no.querySelectorAll("details table tbody tr").length,
        legenda: no.querySelector("details table caption")?.textContent ?? "",
      })),
    );
    total += figuras.length;
    for (const figura of figuras) {
      if (figura.resumo !== "Ver como tabela" || figura.linhas === 0 || figura.legenda === "") {
        faltando.push(`${rota}: ${figura.titulo}`);
      }
    }
  }
  expect(total).toBeGreaterThan(15);
  expect(faltando).toEqual([]);
});
test("a tabela equivalente do mapa abre pelo teclado e o botão de uma UF leva ao detalhe", async ({ page }) => {
  await page.goto("/");
  await aguardar(page);
  const mapa = page.locator("figure", { hasText: "Onde a Paraíba está no mapa?" });
  const resumo = mapa.getByText("Ver como tabela");
  await resumo.focus();
  await page.keyboard.press("Enter");
  const regiao = mapa.getByRole("region", { name: /^Tabela:/ });
  await expect(regiao).toBeVisible();
  await regiao.focus();
  await expect(regiao).toBeFocused();
  const botao = mapa.getByRole("button", { name: "Abrir Pernambuco" });
  await botao.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/uf\/PE/);
});
test("as barras do Panorama também têm o caminho por teclado na tabela equivalente", async ({ page }) => {
  await page.goto("/");
  await aguardar(page);
  const barras = page.locator("figure", { hasText: "Quais UFs produzem" });
  await barras.getByText("Ver como tabela").focus();
  await page.keyboard.press("Enter");
  await barras.getByRole("button", { name: "Abrir Bahia" }).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/uf\/BA/);
});
test("com movimento reduzido, os indicadores de carregamento não animam", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/api/v1/**", async (rota) => {
    await new Promise((resolver) => setTimeout(resolver, 1500));
    await rota.continue();
  });
  await page.goto("/uf/PB");
  const pulsando = page.locator("[class*='animate-pulse']");
  await expect(pulsando.first()).toBeVisible();
  const animacoes = await pulsando.evaluateAll((nos) => nos.map((no) => getComputedStyle(no).animationName));
  expect(animacoes.length).toBeGreaterThan(0);
  expect(animacoes.every((nome) => nome === "none")).toBe(true);
});
test("sem a preferência de movimento reduzido, o carregamento anima", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.route("**/api/v1/**", async (rota) => {
    await new Promise((resolver) => setTimeout(resolver, 1500));
    await rota.continue();
  });
  await page.goto("/uf/PB");
  const pulsando = page.locator("[class*='animate-pulse']").first();
  await expect(pulsando).toBeVisible();
  expect(await pulsando.evaluate((no) => getComputedStyle(no).animationName)).not.toBe("none");
});
