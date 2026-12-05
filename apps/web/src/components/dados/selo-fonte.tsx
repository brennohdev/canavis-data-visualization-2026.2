import { cva } from "class-variance-authority";
import { Texto } from "@/components/ui/texto";
import type { FonteMercado } from "@/lib/api-mercado";
import {
  estadoDaFonte,
  formatarData,
  textoDefasagem,
  type EstadoFonte,
} from "@/lib/mercado";
const selo = cva(
  "inline-flex items-center gap-1 rounded-full border bg-superficie px-2.5 py-0.5 text-sm font-semibold",
  {
    variants: {
      estado: {
        ao_vivo: "border-marca text-marca",
        snapshot: "border-eixo text-neutro-dado-texto",
        fora: "border-abaixo-texto border-dashed text-abaixo-texto",
      },
    },
  },
);
const ROTULO: Record<EstadoFonte, string> = {
  ao_vivo: "Ao vivo",
  snapshot: "Cópia salva",
  fora: "Fora do ar",
};
const MARCA: Record<EstadoFonte, string> = {
  ao_vivo: "●",
  snapshot: "◆",
  fora: "▲",
};
export interface SeloFonteProps {
  fonte: FonteMercado;
}
export function SeloFonte({ fonte }: SeloFonteProps) {
  const estado = estadoDaFonte(fonte);
  return (
    <li
      data-fonte={fonte.fonte_id}
      data-estado={estado}
      className="space-y-1.5 py-3 first:pt-0 last:pb-0"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className={selo({ estado })}>
          <span aria-hidden="true">{MARCA[estado]}</span>
          {ROTULO[estado]}
        </span>
        {fonte.nao_oficial && (
          <span className="text-sm text-neutro-dado-texto">
            Fonte não oficial
          </span>
        )}
      </div>
      <p className="text-sm leading-snug font-semibold">{fonte.nome}</p>
      {estado === "fora" ? (
        <Texto role="status" tom="erro" tamanho="pequeno">
          Fonte fora do ar. O restante da tela segue com as demais fontes.
          {fonte.dado_ate === null
            ? ""
            : ` Último dado de ${formatarData(fonte.dado_ate)}.`}
        </Texto>
      ) : (
        <Texto tom="secundario" tamanho="pequeno">
          {textoDefasagem(fonte)}
          {fonte.coletado_em === null
            ? ""
            : `. Coletado em ${formatarData(fonte.coletado_em)}`}
        </Texto>
      )}
    </li>
  );
}

export interface ListaFontesProps {
  fontes: readonly FonteMercado[];
  titulo: string;
}
export function ListaFontes({ fontes, titulo }: ListaFontesProps) {
  return (
    <ul aria-label={titulo} className="divide-y divide-borda-suave">
      {fontes.map((fonte) => (
        <SeloFonte key={fonte.fonte_id} fonte={fonte} />
      ))}
    </ul>
  );
}

export interface RodapeFonteProps {
  fontes: readonly FonteMercado[];
}

export function RodapeFonte({ fontes }: RodapeFonteProps) {
  if (fontes.length === 0) return null;
  return (
    <ul
      aria-label="Fontes deste gráfico"
      className="flex flex-wrap gap-x-4 gap-y-1 border-t border-borda-suave pt-3 text-sm text-texto-secundario"
    >
      {fontes.map((fonte) => {
        const estado = estadoDaFonte(fonte);
        return (
          <li key={fonte.fonte_id}>
            <span aria-hidden="true">{MARCA[estado]} </span>
            {`${fonte.nome} · ${ROTULO[estado].toLowerCase()}${fonte.dado_ate === null ? "" : `, dado até ${formatarData(fonte.dado_ate)}`}`}
          </li>
        );
      })}
    </ul>
  );
}
