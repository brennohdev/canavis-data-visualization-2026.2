import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ler = (arquivo: string) =>
  readFileSync(path.resolve(import.meta.dirname, "../styles", arquivo), "utf8");
const cores = new Map<string, string>(
  [
    ...(ler("tokens.css") + ler("marca.css")).matchAll(
      /--color-([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})/g,
    ),
  ].map((m) => [m[1], m[2]]),
);

function cor(nome: string): string {
  const valor = cores.get(nome);
  if (!valor) throw new Error(`Token --color-${nome} não encontrado`);
  return valor;
}

function luminancia(hex: string): number {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function razao(a: string, b: string): number {
  const [claro, escuro] = [luminancia(cor(a)), luminancia(cor(b))].sort(
    (x, y) => y - x,
  );
  return (claro + 0.05) / (escuro + 0.05);
}

const textos: [string, string][] = [
  ["texto", "creme"],
  ["texto-secundario", "creme"],
  ["texto-secundario", "creme-funda"],
  ["marca", "creme"],
  ["marca", "marca-clara"],
  ["abaixo-texto", "creme"],
  ["abaixo-texto", "superficie"],
  ["acucar-texto", "creme"],
  ["neutro-dado-texto", "creme"],
  ["neutro-dado-texto", "superficie"],
  ["marca", "superficie"],
  ["texto", "marca-clara"],
];

const formas: [string, string][] = [
  ["laranja-marca", "creme"],
  ["laranja-marca", "superficie"],
  ["marca", "creme"],
  ["eixo", "creme"],
  ["eixo", "superficie"],
  ["eixo", "creme-funda"],
];

describe("contraste dos tokens de marca (WCAG 2.1 AA)", () => {
  it.each(textos)(
    "texto %s sobre %s tem pelo menos 4,5:1",
    (primeiro, segundo) => {
      expect(razao(primeiro, segundo)).toBeGreaterThanOrEqual(4.5);
    },
  );
  it.each(formas)(
    "forma %s sobre %s tem pelo menos 3:1",
    (primeiro, segundo) => {
      expect(razao(primeiro, segundo)).toBeGreaterThanOrEqual(3);
    },
  );
  it("a borda suave é decorativa e fica abaixo de 3:1, nunca como única pista", () => {
    expect(razao("borda-suave", "creme")).toBeLessThan(3);
  });
  it("o texto branco sobre a faixa verde e sobre a marca mantém 4,5:1", () => {
    expect(razao("superficie", "marca")).toBeGreaterThanOrEqual(4.5);
    expect(razao("superficie", "rampa-6")).toBeGreaterThanOrEqual(4.5);
  });
});

const rampa = [1, 2, 3, 4, 5, 6].map((n) => `rampa-${n}`);
describe("rampa sequencial do mapa", () => {
  it("a luminância cai a cada classe, então a ordem se lê sem a cor", () => {
    const valores = rampa.map((nome) => luminancia(cor(nome)));
    for (let i = 1; i < valores.length; i += 1) {
      expect(valores[i]).toBeLessThan(valores[i - 1] as number);
    }
  });
  it.each(rampa.slice(1).map((nome, i) => [rampa[i] as string, nome]))(
    "%s e %s se distinguem por pelo menos 1,3:1",
    (anterior, seguinte) => {
      expect(razao(anterior, seguinte)).toBeGreaterThanOrEqual(1.3);
    },
  );
  it("não usa o par verde e vermelho: o matiz é um só, verde", () => {
    for (const nome of rampa) {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(cor(nome).slice(i, i + 2), 16));
      expect(g).toBeGreaterThan(r as number);
      expect(g).toBeGreaterThanOrEqual(b as number);
    }
  });
  it("o contorno das áreas claras e o ausente hachurado ficam acima de 3:1 sobre o fundo branco", () => {
    expect(razao("contorno-area", "superficie")).toBeGreaterThanOrEqual(3);
    expect(razao("ausente", "superficie")).toBeGreaterThanOrEqual(3);
  });
  it("sem produção em cinza claro se distingue da classe 1, do ausente e tem contorno acima de 3:1", () => {
    expect(razao("sem-producao", "rampa-1")).toBeGreaterThanOrEqual(1.1);
    expect(razao("sem-producao", "ausente")).toBeGreaterThanOrEqual(3);
    expect(razao("contorno-area", "sem-producao")).toBeGreaterThanOrEqual(3);
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(cor("sem-producao").slice(i, i + 2), 16));
    expect(Math.max(r as number, g as number, b as number) - Math.min(r as number, g as number, b as number)).toBeLessThanOrEqual(8);
  });
  it("a divisa branca entre áreas escuras separa as classes 4 a 6", () => {
    for (const nome of rampa.slice(3)) {
      expect(razao("superficie", nome)).toBeGreaterThanOrEqual(3);
    }
  });
});
