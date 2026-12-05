import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const { padroes } = JSON.parse(
  readFileSync(path.resolve(import.meta.dirname, "../../../config/termos-proibidos.json"), "utf-8"),
) as { padroes: { id: string; padrao: string; ignorar_caixa: boolean }[] };

const ROTA_COM_NOME_TECNICO = "/metodologia";
const SELETOR_NOME_TECNICO = "[data-nome-tecnico]";

const TELAS = [
  "/",
  "/?tier=pequena",
  "/uf/PB",
  "/uf/SP?ano=2021",
  "/microrregiao/25021",
  "/municipios",
  "/municipios?area_min=999999",
  "/municipio/2507507",
  "/cenarios",
  "/cenarios?meta=70&cambio=5.5&ice=20",
  "/mercado",
  "/prioridades",
  "/prioridades?uf=AC",
  "/prioridades?ano=2003",
  "/metodologia",
  "/uf/XX",
  "/nao-existe",
];

for (const caminho of TELAS) {
  test(`${caminho} usa só português simples, com os textos reais da API`, async ({ page }) => {
    await page.goto(caminho);
    await expect(page.locator("h1")).toBeVisible();
    await page.waitForLoadState("networkidle");
    const isentar = caminho === ROTA_COM_NOME_TECNICO;
    const nomesTecnicos = await page.locator(SELETOR_NOME_TECNICO).count();
    if (isentar) expect(nomesTecnicos).toBeGreaterThan(0);
    else expect(nomesTecnicos).toBe(0);
    const textos = await page.evaluate(({ isentar, seletor }) => {
      for (const detalhe of Array.from(document.querySelectorAll("details"))) detalhe.open = true;
      const atributos = ["aria-label", "title", "alt", "placeholder"];
      const corpo = document.body.cloneNode(true) as HTMLElement;
      if (isentar) for (const nome of Array.from(corpo.querySelectorAll(seletor))) nome.remove();
      const achados = [corpo.textContent ?? ""];
      for (const elemento of Array.from(corpo.querySelectorAll("*"))) {
        for (const atributo of atributos) {
          const valor = elemento.getAttribute(atributo);
          if (valor !== null) achados.push(valor);
        }
      }
      return achados;
    }, { isentar, seletor: SELETOR_NOME_TECNICO });
    const achados = padroes.flatMap(({ id, padrao, ignorar_caixa }) => {
      const regex = new RegExp(padrao, ignorar_caixa ? "i" : "");
      return textos.flatMap((texto) => {
        const achado = regex.exec(texto);
        return achado === null ? [] : [`${id}: «${achado[0]}»`];
      });
    });
    expect(achados).toEqual([]);
  });
}
