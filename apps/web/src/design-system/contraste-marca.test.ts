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
