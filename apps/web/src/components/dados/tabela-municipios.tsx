import type { ComponentProps } from "react";
import type { components } from "@/lib/api-tipos";
import { formatarInteiro, formatarPercentual } from "@/lib/formato";

export type ItemMunicipio = components["schemas"]["ItemMunicipioResposta"];

export type TabelaMunicipiosProps = Omit<ComponentProps<"table">, "className" | "style" | "children"> & {
  itens: readonly ItemMunicipio[];
  legenda: string;
};

const SITUACOES: Record<string, string> = {
  presente: "Com produção",
  sem_producao: "Sem produção",
  suprimido: "Dado suprimido",
  sem_registro: "Sem registro",
};

export function TabelaMunicipios({ itens, legenda, ...props }: TabelaMunicipiosProps) {
  return (
    <table className="w-full text-left text-sm" {...props}>
      <caption className="pb-2 text-left text-texto-secundario">{legenda}</caption>
      <thead>
        <tr>
          <th scope="col">Município</th>
          <th scope="col" className="text-right">
            Área colhida (ha)
          </th>
          <th scope="col" className="text-right">
            Participação
          </th>
          <th scope="col">Situação</th>
        </tr>
      </thead>
      <tbody>
        {itens.map((item) => (
          <tr key={item.territorio_id} className="border-t border-grade">
            <th scope="row" className="font-normal">
              {item.nome}
            </th>
            <td className="text-right">{formatarInteiro(item.area_colhida_ha)}</td>
            <td className="text-right">{formatarPercentual(item.participacao_area_pb)}</td>
            <td>{SITUACOES[item.situacao] ?? item.situacao}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
