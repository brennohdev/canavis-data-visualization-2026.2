import { useQuery } from "@tanstack/react-query";
import { Carregando, ErroCarga } from "@/components/dados/estado-consulta";
import { Kpi } from "@/components/dados/kpi";
import { Grade } from "@/components/ui/grade";
import { buscarPanorama, ErroApi, type PanoramaResposta } from "@/lib/api";
import type { Ref } from "@/lib/busca";
import { formatarInteiro, formatarPercentual, formatarToneladasPorHa } from "@/lib/formato";

const INDICADOR_DA_REF: Record<Ref, { id: string; rotulo: string }> = {
  selecao: { id: "desvio_vs_selecao", rotulo: "Desvio contra a seleção" },
  grupo: { id: "desvio_vs_grupo", rotulo: "Desvio contra o grupo de escala" },
  participacao: { id: "participacao_regional", rotulo: "Participação regional" },
};

function valorDo(panorama: PanoramaResposta, id: string): number | null {
  return panorama.indicadores.find((item) => item.id === id)?.valor ?? null;
}

export function PainelPanorama({
  territorio,
  ano,
  ref,
}: {
  territorio: string;
  ano: number;
  ref: Ref;
}) {
  const consulta = useQuery({
    queryKey: ["panorama", territorio, ano],
    queryFn: () => buscarPanorama(territorio, ano),
    retry: false,
  });
  if (consulta.isPending) return <Carregando />;
  if (consulta.isError) {
    return (
      <ErroCarga mensagem={consulta.error instanceof ErroApi ? consulta.error.message : undefined} />
    );
  }
  const dados = consulta.data;
  const desvio = INDICADOR_DA_REF[ref];
  return (
    <Grade colunas="pares">
      <Kpi
        rotulo="Produtividade"
        valor={formatarToneladasPorHa(valorDo(dados, "produtividade_ponderada"))}
        detalhe={{
          rotulo: "Quantidade produzida",
          valor:
            dados.quantidade_produzida_t === null
              ? formatarInteiro(null)
              : `${formatarInteiro(dados.quantidade_produzida_t)} t`,
        }}
      />
      <Kpi rotulo={desvio.rotulo} valor={formatarPercentual(valorDo(dados, desvio.id))} />
    </Grade>
  );
}
