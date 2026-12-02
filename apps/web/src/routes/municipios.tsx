import { useQuery } from "@tanstack/react-query";
import { Carregando, ErroCarga } from "@/components/dados/estado-consulta";
import { EstadoDaVisao } from "@/components/dados/estado-da-visao";
import { LinkRota } from "@/components/dados/link-rota";
import { TabelaMunicipios } from "@/components/dados/tabela-municipios";
import { Botao } from "@/components/ui/botao";
import { Pagina } from "@/components/ui/pagina";
import { Texto } from "@/components/ui/texto";
import { Titulo } from "@/components/ui/titulo";
import { buscarMunicipios, ErroApi } from "@/lib/api";
import type { Ordem } from "@/lib/busca";
import { useAtualizarBusca, useBuscaAtual } from "@/lib/navegacao";

const POR_PAGINA = 20;

const ORDENACAO = {
  area: { ordenar: "area_colhida_ha", ordem: "desc" },
  participacao: { ordenar: "participacao_area_pb", ordem: "desc" },
  nome: { ordenar: "nome", ordem: "asc" },
} as const;

export function TelaMunicipios({
  ano,
  ordem,
  areaMin,
  pagina,
}: {
  ano: number;
  ordem: Ordem;
  areaMin: number;
  pagina: number;
}) {
  const busca = useBuscaAtual();
  const atualizar = useAtualizarBusca();
  const ordenacao = ORDENACAO[ordem];
  const consulta = useQuery({
    queryKey: ["municipios", ano, ordem],
    queryFn: () => buscarMunicipios(ano, ordenacao.ordenar, ordenacao.ordem),
    retry: false,
  });
  const itens = (consulta.data?.itens ?? []).filter(
    (item) => areaMin === 0 || (item.area_colhida_ha ?? 0) >= areaMin,
  );
  const totalPaginas = Math.max(1, Math.ceil(itens.length / POR_PAGINA));
  const atual = Math.min(pagina, totalPaginas);
  const visiveis = itens.slice((atual - 1) * POR_PAGINA, atual * POR_PAGINA);
  return (
    <Pagina>
      <LinkRota destino="uf" sigla="PB" tamanho="pequeno">
        Voltar para a Paraíba
      </LinkRota>
      <Titulo nivel={1}>Municípios da Paraíba</Titulo>
      {consulta.isPending && <Carregando />}
      {consulta.isError && (
        <ErroCarga
          mensagem={consulta.error instanceof ErroApi ? consulta.error.message : undefined}
        />
      )}
      {consulta.isSuccess && (
        <>
          <TabelaMunicipios itens={visiveis} legenda={`Municípios da Paraíba em ${ano}`} />
          <Texto tom="secundario" tamanho="pequeno">
            Página {atual} de {totalPaginas}, {itens.length} municípios
          </Texto>
          <Botao
            disabled={atual <= 1}
            onClick={() => atualizar((anterior) => ({ ...anterior, pagina: atual - 1 }))}
          >
            Página anterior
          </Botao>
          <Botao
            disabled={atual >= totalPaginas}
            onClick={() => atualizar((anterior) => ({ ...anterior, pagina: atual + 1 }))}
          >
            Próxima página
          </Botao>
        </>
      )}
      <EstadoDaVisao rota="municipios" busca={busca} />
    </Pagina>
  );
}
