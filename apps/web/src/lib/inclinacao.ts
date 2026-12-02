import type { ClasseInclinacao, LinhaInclinacao } from "@/components/ui/grafico-inclinacao";
import { PALAVRA_CLASSE } from "@/components/ui/grafico-inclinacao";
import type { SerieIndicadorResposta } from "@/lib/api";
const NUMERO_SINAL = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  signDisplay: "exceptZero",
});
function classeDe(classe: string): ClasseInclinacao {
  if (classe === "sobe" || classe === "cai" || classe === "estavel") return classe;
  return "indefinida";
}
export function linhasDeInclinacao(
  tendencias: SerieIndicadorResposta["tendencias"] | undefined,
  janela: number,
): LinhaInclinacao[] {
  return (tendencias ?? [])
    .filter((item) => item.janela === janela)
    .sort((a, b) => Number(a.sem_ultimo_ano) - Number(b.sem_ultimo_ano))
    .map((item) => {
      const classe = classeDe(item.classe);
      const intervalo =
        item.ic95_inferior === null || item.ic95_superior === null
          ? ""
          : ` [${NUMERO_SINAL.format(item.ic95_inferior)}; ${NUMERO_SINAL.format(item.ic95_superior)}]`;
      return {
        id: item.sem_ultimo_ano ? "sem" : "com",
        rotulo: `${item.ano_inicial ?? "?"}–${item.ano_final ?? "?"}${item.sem_ultimo_ano && item.ano_final !== null ? `, sem ${item.ano_final + 1}` : ""}`,
        valor: item.inclinacao_t_ha_ano,
        inferior: item.ic95_inferior,
        superior: item.ic95_superior,
        classe,
        oco: item.sem_ultimo_ano,
        texto:
          item.inclinacao_t_ha_ano === null
            ? PALAVRA_CLASSE[classe]
            : `${PALAVRA_CLASSE[classe]} · ${NUMERO_SINAL.format(item.inclinacao_t_ha_ano)}${intervalo}`,
      };
    });
}
