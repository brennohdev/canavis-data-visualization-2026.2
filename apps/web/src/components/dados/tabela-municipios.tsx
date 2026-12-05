import type { ComponentProps, ReactNode } from "react";
import type { components } from "@/lib/api-tipos";
import { formatarInteiro, formatarPercentual, formatarUmaCasa } from "@/lib/formato";
export type ItemMunicipio = components["schemas"]["ItemMunicipioResposta"];
export type TabelaMunicipiosProps = Omit<ComponentProps<"table">, "className" | "style" | "children"> & {
  itens: readonly ItemMunicipio[];
  legenda: string;
  comProdutividade?: boolean;
  renderNome?: (item: ItemMunicipio) => ReactNode;
};
const SITUACOES: Record<string, string> = {
  presente: "Com produção",
  sem_producao: "Sem produção",
  suprimido: "Dado não divulgado",
  sem_registro: "Sem registro",
};
function Situacao({ situacao }: { situacao: string }) {
  const texto = SITUACOES[situacao] ?? situacao;
  if (situacao !== "suprimido" && situacao !== "sem_registro") return <>{texto}</>;
  return (
    <span className="inline-flex items-center gap-2">
      <span aria-hidden="true" className="hachura-ausente inline-block size-4 rounded-sm" />
      {texto}
    </span>
  );
}
export function TabelaMunicipios({
  itens,
  legenda,
  comProdutividade = false,
  renderNome,
  ...props
}: TabelaMunicipiosProps) {
  return (
    <table className="w-full text-left text-sm" {...props}>
      <caption className="pb-2 text-left text-texto-secundario">{legenda}</caption>
      <thead>
        <tr>
          <th scope="col" className="px-3 py-2">
            Município
          </th>
          <th scope="col" className="px-3 py-2 text-right">
            Área colhida (ha)
          </th>
          <th scope="col" className="px-3 py-2 text-right">
            Participação
          </th>
          {comProdutividade && (
            <th scope="col" className="px-3 py-2 text-right">
              Produtividade (t/ha), informativa
            </th>
          )}
          <th scope="col" className="px-3 py-2">
            Situação
          </th>
        </tr>
      </thead>
      <tbody>
        {itens.map((item) => (
          <tr key={item.territorio_id} className="border-t border-grade">
            <th scope="row" className="px-3 py-1.5 font-normal">
              {renderNome === undefined ? item.nome : renderNome(item)}
            </th>
            <td className="num px-3 text-right">{formatarInteiro(item.area_colhida_ha)}</td>
            <td className="num px-3 text-right">{formatarPercentual(item.participacao_area_pb)}</td>
            {comProdutividade && (
              <td className="num px-3 text-right text-texto-secundario">
                {formatarUmaCasa(item.produtividade_t_ha)}
              </td>
            )}
            <td className="px-3">
              <Situacao situacao={item.situacao} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
