import type { ComponentProps, ReactNode } from "react";
import { Texto } from "@/components/ui/texto";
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
    <table className="w-full text-left" {...props}>
      <caption className="pb-2 text-left">
        <Texto como="span" tamanho="pequeno" tom="secundario">
          {legenda}
        </Texto>
      </caption>
      <thead>
        <tr>
          <th scope="col" className="px-3 py-2">
            <Texto como="span" tamanho="pequeno" peso="seminegrito">
              Município
            </Texto>
          </th>
          <th scope="col" className="px-3 py-2 text-right">
            <Texto como="span" tamanho="pequeno" peso="seminegrito">
              Área colhida (ha)
            </Texto>
          </th>
          <th scope="col" className="px-3 py-2 text-right">
            <Texto como="span" tamanho="pequeno" peso="seminegrito">
              Participação
            </Texto>
          </th>
          {comProdutividade && (
            <th scope="col" className="px-3 py-2 text-right">
              <Texto como="span" tamanho="pequeno" peso="seminegrito">
                Produtividade (t/ha), informativa
              </Texto>
            </th>
          )}
          <th scope="col" className="px-3 py-2">
            <Texto como="span" tamanho="pequeno" peso="seminegrito">
              Situação
            </Texto>
          </th>
        </tr>
      </thead>
      <tbody>
        {itens.map((item) => (
          <tr key={item.territorio_id} className="border-t border-grade">
            <th scope="row" className="px-3 py-1.5">
              <Texto como="span" tamanho="pequeno">
                {renderNome === undefined ? item.nome : renderNome(item)}
              </Texto>
            </th>
            <td className="px-3 text-right">
              <Texto como="span" tamanho="pequeno" numerico>
                {formatarInteiro(item.area_colhida_ha)}
              </Texto>
            </td>
            <td className="px-3 text-right">
              <Texto como="span" tamanho="pequeno" numerico>
                {formatarPercentual(item.participacao_area_pb)}
              </Texto>
            </td>
            {comProdutividade && (
              <td className="px-3 text-right">
                <Texto como="span" tamanho="pequeno" tom="secundario" numerico>
                  {formatarUmaCasa(item.produtividade_t_ha)}
                </Texto>
              </td>
            )}
            <td className="px-3">
              <Texto como="span" tamanho="pequeno">
                <Situacao situacao={item.situacao} />
              </Texto>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
