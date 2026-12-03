import type { ClasseInclinacao } from "@/components/ui/grafico-inclinacao";
import type { TendenciaTerritorio } from "@/lib/api";
const NUMERO = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const PALAVRA_SIMPLES: Record<ClasseInclinacao, string> = {
  sobe: "sobe",
  estavel: "estável",
  cai: "cai",
  indefinida: "sem estimativa",
};
export interface LeituraDaTendencia {
  classe: ClasseInclinacao;
  frase: string;
  resumo: string;
  avisos: string[];
}
export function classeDaTendencia(classe: string): ClasseInclinacao {
  if (classe === "sobe" || classe === "cai" || classe === "estavel") return classe;
  return "indefinida";
}
const DUAS_CASAS = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
function numero(valor: number): string {
  const arredondado = Number(valor.toFixed(1));
  if (arredondado === 0 && valor !== 0) return DUAS_CASAS.format(valor);
  return NUMERO.format(arredondado === 0 ? 0 : valor);
}
export function lerTendencia(item: TendenciaTerritorio, janela: number): LeituraDaTendencia {
  const classe = classeDaTendencia(item.classe);
  const { inclinacao_t_ha_ano: inclinacao, ic95_inferior: inferior, ic95_superior: superior } = item;
  if (classe === "indefinida" || inclinacao === null || inferior === null || superior === null) {
    return {
      classe: "indefinida",
      frase: `Sem estimativa: faltam anos com produção registrada nos últimos ${janela} anos.`,
      resumo: "sem estimativa",
      avisos: [],
    };
  }
  const faixa = `de ${numero(inferior)} a ${numero(superior)} t/ha`;
  const avisos: string[] = [];
  if (item.robusta_concorda === false) {
    avisos.push("Um ou dois anos fora do padrão podem estar puxando este resultado.");
  }
  if (
    item.classe_sem_ultimo_ano !== null &&
    item.classe_sem_ultimo_ano !== item.classe &&
    item.ano_final !== null
  ) {
    avisos.push(
      `Sem o último ano (${item.ano_final}), o resultado passa a ser «${PALAVRA_SIMPLES[classeDaTendencia(item.classe_sem_ultimo_ano)]}».`,
    );
  }
  const resumo = `${numero(inclinacao)} t/ha por ano (${faixa})`;
  if (classe === "estavel") {
    return {
      classe,
      frase: `Estável: não dá para afirmar se sobe ou cai. A estimativa é de ${numero(inclinacao)} t/ha por ano, com margem de incerteza ${faixa}, que inclui zero.`,
      resumo,
      avisos,
    };
  }
  return {
    classe,
    frase: `${classe === "sobe" ? "Sobe" : "Cai"} cerca de ${numero(Math.abs(inclinacao))} t/ha por ano. A margem de incerteza vai ${faixa}.`,
    resumo,
    avisos,
  };
}
function plural(quantidade: number, singular: string, pluralForma: string): string {
  return `${quantidade} ${quantidade === 1 ? singular : pluralForma}`;
}
export function resumirTendencias(itens: readonly TendenciaTerritorio[], janela: number): string {
  const contagem = { sobe: 0, estavel: 0, cai: 0, indefinida: 0 };
  for (const item of itens) contagem[classeDaTendencia(item.classe)] += 1;
  const com = contagem.sobe + contagem.estavel + contagem.cai;
  if (com === 0) {
    return `Nenhuma microrregião tem anos com produção suficientes para estimar a tendência dos últimos ${janela} anos.`;
  }
  const sobe = contagem.sobe === 1 ? "1 sobe" : `${contagem.sobe} sobem`;
  const estavel = contagem.estavel === 1 ? "1 fica estável" : `${contagem.estavel} ficam estáveis`;
  const cai = contagem.cai === 0 ? "nenhuma cai" : contagem.cai === 1 ? "1 cai" : `${contagem.cai} caem`;
  const sem =
    contagem.indefinida === 0
      ? ""
      : ` ${plural(contagem.indefinida, "microrregião fica", "microrregiões ficam")} sem estimativa por faltar ano com produção.`;
  return `Nos últimos ${janela} anos, ${sobe}, ${estavel} e ${cai} (${plural(com, "microrregião com estimativa", "microrregiões com estimativa")}).${sem}`;
}
