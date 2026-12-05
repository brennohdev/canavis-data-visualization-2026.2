import { cva } from "class-variance-authority";

const amostra = cva("inline-block shrink-0 rounded-sm border border-contorno-area/40", {
  variants: {
    tom: {
      rampa1: "bg-rampa-1",
      rampa2: "bg-rampa-2",
      rampa3: "bg-rampa-3",
      rampa4: "bg-rampa-4",
      rampa5: "bg-rampa-5",
      rampa6: "bg-rampa-6",
      ausente: "hachura-ausente",
      semProducao: "bg-sem-producao",
      ganhou: "bg-marca",
      perdeu: "bg-abaixo",
      manteve: "bg-neutro-dado",
      serieAnual: "bg-marca",
      faixa: "bg-marca/20",
    },
    forma: {
      quadro: "size-4",
      linha: "h-1 w-5 border-0",
    },
  },
  defaultVariants: { forma: "quadro" },
});

export type TomLegenda = NonNullable<Parameters<typeof amostra>[0]>["tom"];

export interface ItemLegendaGrafico {
  id: string;
  tom: NonNullable<TomLegenda>;
  rotulo: string;
}

export interface LegendaGraficoProps {
  titulo: string;
  itens: readonly ItemLegendaGrafico[];
  forma?: "quadro" | "linha";
}

export function LegendaGrafico({ titulo, itens, forma = "quadro" }: LegendaGraficoProps) {
  return (
    <div className="space-y-1.5 text-sm text-texto-secundario">
      <p className="font-semibold text-texto">{titulo}</p>
      <ul className="flex flex-wrap gap-x-4 gap-y-1.5">
        {itens.map((item) => (
          <li key={item.id} className="flex items-center gap-1.5">
            <span aria-hidden="true" className={amostra({ tom: item.tom, forma })} />
            {item.rotulo}
          </li>
        ))}
      </ul>
    </div>
  );
}
