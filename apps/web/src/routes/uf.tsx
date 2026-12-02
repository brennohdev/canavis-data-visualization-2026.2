import { useQuery } from "@tanstack/react-query";
import { Carregando, ErroCarga } from "@/components/dados/estado-consulta";
import { Kpi } from "@/components/dados/kpi";
import { ItemLegenda, Legenda } from "@/components/dados/legenda";
import { PainelLeitura } from "@/components/dados/painel-leitura";
import { EstadoDaVisao } from "@/components/dados/estado-da-visao";
import { LinkRota } from "@/components/dados/link-rota";
import { Pagina } from "@/components/ui/pagina";
import { Titulo } from "@/components/ui/titulo";
import { buscarInsights, buscarProducaoUF, ErroApi } from "@/lib/api";
import {
  formatarDiferencaToneladasPorHa,
  formatarInteiro,
  formatarToneladasPorHa,
} from "@/lib/formato";
import { useBuscaAtual } from "@/lib/navegacao";

const MICRORREGIAO_EXEMPLO = { cod: "25021", nome: "Sapé" };

export function TelaUF({ sigla, ano, meta }: { sigla: string; ano: number; meta?: number }) {
  const busca = useBuscaAtual();
  const consulta = useQuery({
    queryKey: ["producao-uf", sigla, ano],
    queryFn: () => buscarProducaoUF(sigla, ano),
    retry: false,
  });

  const territorio = consulta.data?.territorio_id;
  const insights = useQuery({
    queryKey: ["insights", territorio, ano],
    queryFn: () => {
      if (territorio === undefined) throw new Error("Território indisponível.");
      return buscarInsights(territorio, ano);
    },
    enabled: territorio !== undefined,
    retry: false,
  });

  return (
    <Pagina>
      <LinkRota destino="panorama" tamanho="pequeno">
        Início
      </LinkRota>
      <Titulo nivel={1}>
        Produção de cana: {sigla} em {ano}
      </Titulo>
      {consulta.isPending && <Carregando />}
      {consulta.isError && (
        <ErroCarga
          mensagem={consulta.error instanceof ErroApi ? consulta.error.message : undefined}
        />
      )}
      {consulta.isSuccess && (
        <>
          <Kpi
            rotulo="Produtividade"
            valor={formatarToneladasPorHa(consulta.data.produtividade_t_ha)}
            detalhe={{
              rotulo: "Quantidade produzida",
              valor: `${formatarInteiro(consulta.data.quantidade_produzida_t)} t`,
            }}
          />
          {meta !== undefined && (
            <Kpi
              rotulo="Diferença para a meta"
              valor={formatarDiferencaToneladasPorHa(
                consulta.data.produtividade_t_ha === null
                  ? null
                  : consulta.data.produtividade_t_ha - meta,
              )}
            />
          )}
          {insights.isPending && <Carregando />}
          {insights.isError && (
            <ErroCarga mensagem="Não foi possível carregar o painel de leitura." />
          )}
          {insights.data?.itens.map((item) => (
            <PainelLeitura key={item.texto}>
              {[item.texto, ...item.limitacoes].join(" ")}
            </PainelLeitura>
          ))}
        </>
      )}
      <LinkRota destino="microrregiao" cod={MICRORREGIAO_EXEMPLO.cod}>
        Microrregião de {MICRORREGIAO_EXEMPLO.nome}
      </LinkRota>
      <LinkRota destino="municipios">Ver os municípios</LinkRota>
      <EstadoDaVisao rota="uf" busca={busca} />
      <Legenda titulo="Legenda de exemplo">
        <ItemLegenda padrao="etanol">Etanol</ItemLegenda>
        <ItemLegenda padrao="ausente">Dado ausente</ItemLegenda>
        <ItemLegenda padrao="marca">Paraíba</ItemLegenda>
      </Legenda>
    </Pagina>
  );
}
