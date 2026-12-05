import { useCallback, useMemo } from "react";
import { Carregando, ErroCarga, EstadoVazio } from "@/components/dados/estado-consulta";
import { DefinicoesDaTela } from "@/components/dados/definicoes-da-tela";
import { EstadoDaVisao } from "@/components/dados/estado-da-visao";
import { Kpi, type VariacaoKpi } from "@/components/dados/kpi";
import { LinkRota } from "@/components/dados/link-rota";
import { PainelInsights } from "@/components/dados/painel-insights";
import { TabelaPares, type LinhaPar } from "@/components/dados/tabela-pares";
import { CabecalhoPagina } from "@/components/ui/cabecalho-pagina";
import { Card } from "@/components/ui/card";
import { Fila } from "@/components/ui/fila";
import { Grade } from "@/components/ui/grade";
import { GraficoMapa } from "@/components/ui/grafico-mapa";
import { GraficoRanking, type ItemRanking } from "@/components/ui/grafico-ranking";
import { Pagina } from "@/components/ui/pagina";
import { Pilha } from "@/components/ui/pilha";
import { Secao } from "@/components/ui/secao";
import { Texto } from "@/components/ui/texto";
import { Titulo } from "@/components/ui/titulo";
import { ErroApi } from "@/lib/api";
import { FONTE_PAM } from "@/lib/fontes";
import { sugestaoAplicavel } from "@/lib/sugestoes";
import { TIERS, type Ind, type Ref, type TierSlug } from "@/lib/busca";
import { rotuloDoGrupo } from "@/lib/rotulos";
import {
  useTentarDeNovo,
  useInsights,
  useMalha,
  usePanorama,
  useRanking,
  useSerie,
  useSugestaoPanorama,
  useTerritorios,
} from "@/lib/consultas";
import {
  formatarDiferencaProdutividade,
  formatarInteiro,
  formatarPercentual,
  formatarPercentualSinal,
  formatarProdutividade,
} from "@/lib/formato";
import { CORTES_PRODUTIVIDADE, areasDoMapa, textoDaProdutividade } from "@/lib/mapa";
import { useAtualizarBusca, useBuscaAtual, useIrPara } from "@/lib/navegacao";
import {
  MEDIDA_DA_REF,
  PERGUNTA_DO_GRAFICO,
  diferencaParaAnoAnterior,
  tituloDoAchado,
  valorDoIndicador,
} from "@/lib/pam";
const PB = "uf:25";
const SEM_ROTULO_NO_MAPA = new Set(["DF", "SE", "AL", "RN", "PE"]);
function variacaoDeDesvio(valor: number | null, contra: string): VariacaoKpi | undefined {
  if (valor === null) return undefined;
  const acima = valor > 0;
  return {
    valor,
    texto: valor === 0 ? "igual" : acima ? "acima" : "abaixo",
    contexto: ` ${contra}`,
    palavra: valor === 0 ? "Igual: " : acima ? "Acima: " : "Abaixo: ",
  };
}
function mensagemDe(erro: unknown): string | undefined {
  return erro instanceof ErroApi ? erro.message : undefined;
}
export function TelaInicio({ ano, referencia }: { ano: number; referencia: Ref }) {
  const busca = useBuscaAtual();
  const tentarDeNovo = useTentarDeNovo();
  const irPara = useIrPara();
  const atualizar = useAtualizarBusca();
  const tier: TierSlug | undefined = busca.tier;
  const ind: Ind = busca.ind ?? "produtividade";
  const medida = MEDIDA_DA_REF[referencia];
  const panorama = usePanorama(PB, ano);
  const serie = useSerie(PB, "produtividade_t_ha");
  const territorios = useTerritorios("uf");
  const barras = useRanking("uf", medida.id, ano);
  const produtividade = useRanking("uf", "produtividade_ponderada", ano);
  const participacao = useRanking("uf", "participacao_regional", ano);
  const insights = useInsights(PB, ano, referencia);
  const malha = useMalha("uf");
  const pares = useMemo(
    () =>
      (territorios.data?.territorios ?? []).map((item) => ({
        id: item.territorio_id,
        sigla: item.uf ?? "",
        nome: item.nome,
        tier: item.tier ?? null,
      })),
    [territorios.data],
  );
  const tierDaPB = pares.find((par) => par.id === PB)?.tier ?? null;
  const tierFiltrado = tier === undefined ? null : TIERS[tier];
  const grupoMostrado = tierFiltrado ?? tierDaPB;
  const siglas = useMemo(() => new Map(pares.map((par) => [par.id, par.sigla])), [pares]);
  const tiers = useMemo(() => new Map(pares.map((par) => [par.id, par.tier])), [pares]);
  const itensBarra = useMemo<ItemRanking[]>(
    () =>
      (barras.data?.itens ?? [])
        .filter(
          (item) =>
            tierFiltrado === null ||
            tiers.get(item.territorio_id) === tierFiltrado ||
            item.territorio_id === PB,
        )
        .map((item) => ({
          id: item.territorio_id,
          rotulo: item.nome,
          valor: item.valor,
          ausente: item.valor === null,
          destaque: item.territorio_id === PB,
          texto:
            item.valor === null
              ? "sem informação"
              : medida.comSinal
                ? formatarPercentualSinal(item.valor)
                : formatarPercentual(item.valor),
        })),
    [barras.data, tierFiltrado, tiers, medida],
  );
  const areasMapa = useMemo(
    () =>
      areasDoMapa(malha.data?.areas ?? [], produtividade.data?.itens ?? [], {
        destaque: PB,
        nomeCurto: (nome) => nome,
        rotuloNoMapa: (id) => {
          const sigla = siglas.get(id);
          return sigla === undefined || SEM_ROTULO_NO_MAPA.has(sigla) ? undefined : sigla;
        },
      }),
    [malha.data, produtividade.data, siglas],
  );
  const itemPB = produtividade.data?.itens.find((item) => item.territorio_id === PB);
  const abrirUF = useCallback(
    (id: string) => {
      const sigla = siglas.get(id);
      if (sigla !== undefined && sigla !== "") irPara("uf", `/uf/${sigla}`);
    },
    [siglas, irPara],
  );
  const dados = panorama.data;
  const valorRef = valorDoIndicador(dados, medida.id);
  const variacao = diferencaParaAnoAnterior(serie.data?.pontos, ano);
  const consultaTabela = ind === "participacao" ? participacao : produtividade;
  const rankingTabela = consultaTabela.data;
  const linhasPar = useMemo<LinhaPar[]>(
    () =>
      (rankingTabela?.itens ?? [])
        .filter((item) => tiers.get(item.territorio_id) === grupoMostrado)
        .map((item) => ({
          id: item.territorio_id,
          nome: (
            <LinkRota destino="uf" sigla={siglas.get(item.territorio_id) ?? ""}>
              {item.nome}
            </LinkRota>
          ),
          grupo: item.valor === null ? "sem informação" : rotuloDoGrupo(tiers.get(item.territorio_id) ?? null),
          valor:
            item.valor === null
              ? "sem informação"
              : ind === "participacao"
                ? formatarPercentual(item.valor)
                : formatarProdutividade(item.valor),
          destaque: item.territorio_id === PB,
        })),
    [rankingTabela, tiers, siglas, grupoMostrado, ind],
  );
  const tabelaVazia = ind !== "mix" && rankingTabela !== undefined && linhasPar.length === 0;
  const sugestaoDaApi = useSugestaoPanorama(ano, tier, tabelaVazia);
  const sugestao = sugestaoAplicavel(
    sugestaoDaApi.data?.sugestao,
    { tela: "panorama" },
    atualizar,
  );
  const posicaoPB = linhasPar.findIndex((linha) => linha.destaque === true) + 1;
  const consultasDaTela = [panorama, serie, territorios, barras, produtividade, participacao, malha];
  const emFalha = consultasDaTela.find((consulta) => consulta.isError);
  const subtituloTabela =
    grupoMostrado === null
      ? ""
      : posicaoPB > 0 && grupoMostrado === tierDaPB
        ? `UFs de ${rotuloDoGrupo(grupoMostrado)}: a Paraíba é a ${posicaoPB}ª de ${linhasPar.length} UFs.`
        : `UFs de ${rotuloDoGrupo(grupoMostrado)}: ${linhasPar.length} UFs.`;
  return (
    <Pagina>
      <CabecalhoPagina
        sobretitulo="Panorama nacional"
        titulo={tituloDoAchado("Paraíba", ano, referencia, valorRef)}
      >
        <p>
          Medida em uso: {medida.eixo}. Troque a referência na barra de filtros para
          ver a Paraíba contra as UFs de porte parecido, a seleção de UFs ou o peso na produção.
        </p>
      </CabecalhoPagina>
      {emFalha !== undefined && (
        <ErroCarga
          mensagem={mensagemDe(emFalha.error)}
          aoTentarDeNovo={tentarDeNovo}
        />
      )}
      {panorama.isPending && <Carregando aoTentarDeNovo={tentarDeNovo} />}
      {dados !== undefined && (
        <Grade colunas="indicadores">
          <Kpi
            rotulo="Produtividade da Paraíba"
            valor={formatarProdutividade(valorDoIndicador(dados, "produtividade_ponderada"))}
            variacao={
              variacao === undefined
                ? undefined
                : {
                    valor: variacao.diferenca,
                    texto: formatarDiferencaProdutividade(variacao.diferenca),
                    contexto: ` contra ${variacao.anterior}`,
                  }
            }
            detalhe={{
              rotulo: "Produção",
              valor:
                dados.quantidade_produzida_t === null
                  ? formatarInteiro(null)
                  : `${formatarInteiro(dados.quantidade_produzida_t)} t`,
            }}
          />
          <Kpi
            rotulo={MEDIDA_DA_REF.grupo.rotuloKpi}
            valor={formatarPercentualSinal(valorDoIndicador(dados, "desvio_vs_grupo"))}
            variacao={variacaoDeDesvio(valorDoIndicador(dados, "desvio_vs_grupo"), "das UFs de porte parecido")}
            marcado={referencia === "grupo" ? "Medida do gráfico abaixo" : undefined}
          />
          <Kpi
            rotulo={MEDIDA_DA_REF.selecao.rotuloKpi}
            valor={formatarPercentualSinal(valorDoIndicador(dados, "desvio_vs_selecao"))}
            variacao={variacaoDeDesvio(valorDoIndicador(dados, "desvio_vs_selecao"), "da seleção de UFs")}
            marcado={referencia === "selecao" ? "Medida do gráfico abaixo" : undefined}
          />
          <Kpi
            rotulo={MEDIDA_DA_REF.participacao.rotuloKpi}
            valor={formatarPercentual(valorDoIndicador(dados, "participacao_regional"))}
            marcado={referencia === "participacao" ? "Medida do gráfico abaixo" : undefined}
            detalhe={{ rotulo: "Base", valor: "UFs com dado no ano" }}
          />
        </Grade>
      )}
      <PainelInsights
        insights={insights.data}
        carregando={insights.isPending}
        aoTentarDeNovo={tentarDeNovo}
      />
      <Secao rotulo="Evidência">
        <Grade colunas="principal">
          <Card>
            {barras.isPending && <Carregando altura="grafico" aoTentarDeNovo={tentarDeNovo} />}
            {barras.isSuccess && (
              <GraficoRanking
                titulo={PERGUNTA_DO_GRAFICO[referencia]}
                subtitulo={`${medida.eixo}, ${ano}. A Paraíba está em destaque${tierFiltrado === null ? "" : `; o filtro mostra só as UFs de ${rotuloDoGrupo(tierFiltrado)}`}.`}
                alt={`Barras horizontais por UF em ${ano}: ${medida.eixo}. Paraíba ${itensBarra.find((item) => item.id === PB)?.texto ?? "sem informação"}. Há ${itensBarra.length} UFs no gráfico, ordenadas do maior para o menor valor.`}
                unidade={medida.eixo}
                colunaRotulo="UF"
                itens={itensBarra}
                divergente={medida.comSinal}
                eixo={medida.comSinal ? { esquerda: "abaixo da referência", direita: "acima da referência" } : undefined}
                aoSelecionar={abrirUF}
                clicavel="Clique em uma barra para abrir o detalhe da UF. O ano, a referência e a janela são mantidos."
                fonteTexto={FONTE_PAM}
              />
            )}
          </Card>
          <Pilha>
          <Card>
            {(malha.isPending || produtividade.isPending) && (
              <Carregando altura="grafico" aoTentarDeNovo={tentarDeNovo} />
            )}
            {malha.isSuccess && produtividade.isSuccess && (
              <GraficoMapa
                titulo="Onde a Paraíba está no mapa?"
                subtitulo={`Produtividade por UF em ${ano} (t/ha). A Paraíba tem contorno escuro. Quanto mais escuro o verde, maior a produtividade.`}
                alt={`Mapa do Brasil por UF, colorido pela produtividade em ${ano}. A Paraíba tem ${itemPB === undefined ? "sem informação" : textoDaProdutividade(itemPB.valor, itemPB.situacao)}. A tabela abaixo traz os valores de cada UF.`}
                unidade="Produtividade (t/ha)"
                colunaRotulo="UF"
                areas={areasMapa}
                cortes={CORTES_PRODUTIVIDADE}
                tituloLegenda="Produtividade (t/ha)"
                rotuloSemProducao="sem produção de cana"
                rotuloAusente="sem informação"
                aoSelecionar={abrirUF}
                clicavel="Clique em uma UF para abrir o detalhe. O ano, a referência e a janela são mantidos."
                fonteTexto={`${FONTE_PAM} ${malha.data.atribuicao}`}
                altura={400}
              />
            )}
          </Card>
          <Card>
            <Titulo nivel={2}>
              {ind === "participacao"
                ? "Pares do mesmo porte: participação na produção"
                : "Pares do mesmo porte: produtividade"}
            </Titulo>
            {ind === "mix" ? (
              <>
                <Texto>
                  O mix de açúcar e etanol é medido por UF. Abra o detalhe da Paraíba para ver a
                  participação de cada produto no ATR.
                </Texto>
                <LinkRota destino="uf" sigla="PB">
                  Ver o mix da Paraíba
                </LinkRota>
              </>
            ) : (
              <>
                {subtituloTabela !== "" && (
                  <Texto tom="secundario" tamanho="pequeno">
                    {subtituloTabela}
                  </Texto>
                )}
                {consultaTabela.isPending && (
                  <Carregando aoTentarDeNovo={tentarDeNovo} />
                )}
                {tabelaVazia && (
                  <EstadoVazio sugestao={sugestao}>
                    Troque o ano ou remova o filtro de porte na barra de filtros.
                  </EstadoVazio>
                )}
                {rankingTabela !== undefined && linhasPar.length > 0 && (
                  <TabelaPares
                    legenda={`UFs de ${rotuloDoGrupo(grupoMostrado)} em ${ano}`}
                    colunaValor={ind === "participacao" ? "Participação" : "Produtividade"}
                    linhas={linhasPar}
                  />
                )}
              </>
            )}
          </Card>
          </Pilha>
        </Grade>
      </Secao>
      <Secao rotulo="Detalhe">
        <Card espaco="compacto">
          <Texto tom="secundario">
            Para priorizar área e revisar metas, abra a Paraíba: série por fase, tendência e
            microrregiões.
          </Texto>
          <Fila>
            <LinkRota destino="uf" sigla="PB" variante="contorno">
              Ver a Paraíba
            </LinkRota>
            <LinkRota destino="municipios" variante="contorno">
              Ver os municípios
            </LinkRota>
          </Fila>
        </Card>
      </Secao>
      <DefinicoesDaTela rota="panorama" />
      <EstadoDaVisao rota="panorama" busca={busca} />
    </Pagina>
  );
}
