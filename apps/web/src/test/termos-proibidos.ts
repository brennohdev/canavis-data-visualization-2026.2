import { readFileSync } from "node:fs";
import path from "node:path";
import { SELETOR_NOME_TECNICO } from "@/components/ui/nome-tecnico";

interface PadraoProibido {
  id: string;
  padrao: string;
  ignorar_caixa: boolean;
}

const ARQUIVO = path.resolve(import.meta.dirname, "../../../../config/termos-proibidos.json");
const ATRIBUTOS_DE_TEXTO = ["aria-label", "title", "alt", "placeholder", "aria-description"];

export function padroesProibidos(): { id: string; regex: RegExp }[] {
  const { padroes } = JSON.parse(readFileSync(ARQUIVO, "utf-8")) as { padroes: PadraoProibido[] };
  return padroes.map((item) => ({
    id: item.id,
    regex: new RegExp(item.padrao, item.ignorar_caixa ? "i" : ""),
  }));
}

export const ROTA_COM_NOME_TECNICO = "/metodologia";
export function isentaNomeTecnico(caminho: string): boolean {
  return caminho.split(/[?#]/)[0] === ROTA_COM_NOME_TECNICO;
}
export function textoVisivel(raiz: ParentNode, opcoes: { isentarNomeTecnico?: boolean } = {}): string[] {
  const textos: string[] = [];
  const original = raiz instanceof Document ? raiz.body : (raiz as Element);
  const corpo = original.cloneNode(true) as Element;
  if (opcoes.isentarNomeTecnico === true) {
    for (const elemento of Array.from(corpo.querySelectorAll(SELETOR_NOME_TECNICO))) elemento.remove();
  }
  textos.push(corpo.textContent ?? "");
  for (const elemento of Array.from(corpo.querySelectorAll("*"))) {
    for (const atributo of ATRIBUTOS_DE_TEXTO) {
      const valor = elemento.getAttribute(atributo);
      if (valor !== null) textos.push(valor);
    }
  }
  return textos;
}

export function achadosProibidos(textos: readonly string[]): string[] {
  const padroes = padroesProibidos();
  return padroes.flatMap(({ id, regex }) =>
    textos.flatMap((texto) => {
      const achado = regex.exec(texto);
      return achado === null ? [] : [`${id}: «${achado[0]}»`];
    }),
  );
}
