import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
const { padroes } = JSON.parse(
  readFileSync(path.resolve(import.meta.dirname, "../../../config/termos-proibidos.json"), "utf-8"),
) as { padroes: { id: string; padrao: string; ignorar_caixa: boolean }[] };
async function abrirVerMais(page: Page, titulo: string) {
  await page.locator("summary", { hasText: titulo }).click();
}
test("/uf/PB traz o preço do açúcar e a fatia de açúcar recolhidos, com resultado nulo escrito", async ({ page }) => {
  const externas: string[] = [];
  await page.route(
    (url) => url.hostname !== "127.0.0.1",
    (rota) => {
      externas.push(rota.request().url());
      return rota.abort();
    },
  );
  await page.goto("/uf/PB");
  const resumo = page.locator("summary", { hasText: "Preço do açúcar e fatia de açúcar" });
  await expect(resumo).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: /A fatia de açúcar da Paraíba sobe/ })).toHaveCount(0);
  await resumo.click();
  const grafico = page.locator("figure", { hasText: "A fatia de açúcar da Paraíba sobe quando o açúcar vale mais em reais?" });
  await expect(grafico.locator("svg circle").first()).toBeAttached();
  await expect(grafico.locator("svg circle")).toHaveCount(21);
  await expect(grafico.getByRole("img")).toHaveAttribute("aria-label", /21 safras da Paraíba, de 2005\/06 a 2025\/26/);
  await expect(grafico).toContainText("Banco Mundial");
  await grafico.getByText("Ver como tabela").click();
  await expect(grafico.getByRole("row")).toHaveCount(22);
  const diz = page.getByRole("region", { name: "O que isto diz" }).last();
  await expect(diz).toContainText("Não encontramos relação clara entre o preço do açúcar em reais e a fatia de açúcar da Paraíba");
  await expect(diz).toContainText("21 safras, de 2005/06 a 2025/26");
  await expect(diz).toContainText("Essa margem inclui zero e até o sentido contrário.");
  await expect(diz).toContainText("Por isso não o tratamos como achado.");
  const naoDiz = page.getByRole("region", { name: "O que isto não diz" }).last();
  await expect(naoDiz).toContainText("Ausência de sinal não é prova de ausência de efeito");
  await expect(naoDiz).toContainText("Não é previsão");
  await expect(naoDiz).toContainText("Não diz qual mix escolher");
  expect(externas).toEqual([]);
});
test("o resultado da conta repete entre duas cargas e não usa a bolsa ICE", async ({ page, request }) => {
  const url = "/api/v1/indicadores/sensibilidade-mix?uf=PB";
  const primeira = await (await request.get(url)).json();
  const segunda = await (await request.get(url)).json();
  expect(segunda).toEqual(primeira);
  expect(primeira.fonte_preco).toBe("worldbank");
  expect(primeira.safras).toHaveLength(21);
  await page.goto("/uf/PB");
  await expect(page.locator("h1")).toBeVisible();
});
test("os quadros pequenos resumem as tendências e a tabela traz a margem de cada microrregião", async ({ page }) => {
  await page.goto("/uf/PB");
  await abrirVerMais(page, "Microrregiões em quadros pequenos");
  const quadros = page.locator("figure", { hasText: "Quais microrregiões ganham ou perdem de forma consistente?" });
  await expect(quadros.locator("svg").first()).toBeVisible();
  await quadros.getByText("Ver como tabela").click();
  await expect(quadros.getByRole("columnheader", { name: "Variação por ano e margem de incerteza" })).toBeVisible();
  await expect(quadros.getByRole("row", { name: /Sapé/ })).toContainText(/t\/ha por ano \(de .+ a .+ t\/ha\)|sem estimativa/);
  await expect(page.getByText(/Nos últimos 10 anos, \d+ sobem?, \d+ ficam? estáveis? e/)).toBeVisible();
  await expect(page.getByText("Não diz que a produtividade vai continuar nesse ritmo").first()).toBeVisible();
});
test("a tendência com 5 anos muda de palavra sem recalcular no navegador", async ({ page }) => {
  const consultas: string[] = [];
  page.on("request", (pedido) => {
    if (pedido.url().includes("/indicadores/tendencias")) consultas.push(pedido.url());
  });
  await page.goto("/uf/PB?janela=5");
  await abrirVerMais(page, "Microrregiões em quadros pequenos");
  await expect(page.getByText(/Nos últimos 5 anos, /)).toBeVisible();
  expect(consultas.length).toBeGreaterThan(0);
  expect(consultas.every((url) => url.includes("nivel=microrregiao") && url.includes("janela=5"))).toBe(true);
});
test("a microrregião que sobe diz quanto, com a margem de incerteza, e o que não diz", async ({ page }) => {
  await page.goto("/microrregiao/25015");
  await expect(page.getByText(/Sobe cerca de [\d,]+ t\/ha por ano\. A margem de incerteza vai de [\d,]+ a [\d,]+ t\/ha\./)).toBeVisible();
  await expect(page.getByRole("heading", { level: 3, name: "O que isto não diz" })).toBeVisible();
  await expect(page.getByText("O CanaVis não faz previsão")).toBeVisible();
});
test("a microrregião sem anos suficientes diz que não há estimativa", async ({ page }) => {
  await page.goto("/microrregiao/25001");
  await expect(page.getByText(/Sem estimativa: faltam anos com produção registrada nos últimos 10 anos/)).toBeVisible();
});
test("os textos dos modelos, já abertos, usam só português simples", async ({ page }) => {
  for (const caminho of ["/uf/PB", "/microrregiao/25015"]) {
    await page.goto(caminho);
    await expect(page.locator("h1")).toBeVisible();
    if (caminho === "/uf/PB") {
      await abrirVerMais(page, "Preço do açúcar e fatia de açúcar");
      await abrirVerMais(page, "Microrregiões em quadros pequenos");
      await expect(page.getByRole("region", { name: "O que isto diz" })).toHaveCount(2);
    }
    await page.waitForLoadState("networkidle");
    const textos = await page.evaluate(() => {
      const achados = [document.body.textContent ?? ""];
      for (const elemento of Array.from(document.body.querySelectorAll("*"))) {
        for (const atributo of ["aria-label", "title", "alt"]) {
          const valor = elemento.getAttribute(atributo);
          if (valor !== null) achados.push(valor);
        }
      }
      return achados;
    });
    const achados = padroes.flatMap(({ id, padrao, ignorar_caixa }) => {
      const regex = new RegExp(padrao, ignorar_caixa ? "i" : "");
      return textos.flatMap((texto) => {
        const achado = regex.exec(texto);
        return achado === null ? [] : [`${caminho} ${id}: «${achado[0]}»`];
      });
    });
    expect(achados).toEqual([]);
  }
});
