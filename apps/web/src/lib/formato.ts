const inteiro = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });
const umaCasa = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const duasCasas = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const diferenca = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  signDisplay: "exceptZero",
});
const comSinal = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: "exceptZero",
});
const decimal = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
export const ausente = "dado ausente";

export function formatarInteiro(valor: number | null): string {
  return valor === null ? ausente : inteiro.format(valor);
}

export function formatarUmaCasa(valor: number | null): string {
  return valor === null ? ausente : umaCasa.format(valor);
}

export function formatarToneladasPorHa(valor: number | null): string {
  return valor === null ? ausente : `${umaCasa.format(valor)} t/ha`;
}
export function formatarPercentual(valor: number | null): string {
  return valor === null ? ausente : `${duasCasas.format(valor)} %`;
}
export function formatarDiferencaToneladasPorHa(valor: number | null): string {
  return valor === null ? ausente : `${diferenca.format(valor)} t/ha`;
}
export function formatarDecimal(valor: number): string {
  return decimal.format(valor);
}

export function formatarProdutividade(valor: number | null): string {
  return valor === null ? ausente : `${duasCasas.format(valor)} t/ha`;
}
export function formatarPercentualSinal(valor: number | null): string {
  return valor === null ? ausente : `${comSinal.format(valor)} %`;
}
export function formatarPercentualCurto(valor: number | null): string {
  return valor === null ? ausente : `${umaCasa.format(Math.abs(valor))}%`;
}
export function formatarHectares(valor: number | null): string {
  return valor === null ? ausente : `${inteiro.format(valor)} ha`;
}
export function formatarDiferencaProdutividade(valor: number): string {
  return `${comSinal.format(valor)} t/ha`;
}
export function formatarNumeroCurto(valor: number): string {
  return umaCasa.format(valor);
}
