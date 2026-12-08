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
import { LegendaGrafico } from "@/components/ui/legenda-grafico";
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
  compararProdutividade,
  diferencaParaAnoAnterior,
  tituloDoAchado,
  valorDoIndicador,
} from "@/lib/pam";
const PB = "uf:25";
const SEM_ROTULO_NO_MAPA = new Set(["DF", "SE", "AL", "RN", "PE"]);
const NUMERO_DO_EIXO = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });
const LEGENDA_PRODUTIVIDADE = [
  { id: "acima", tom: "ganhou", rotulo: "acima da média nacional ponderada" },
  { id: "abaixo", tom: "perdeu", rotulo: "abaixo da média nacional ponderada" },
  { id: "igual", tom: "manteve", rotulo: "igual à média nacional ponderada" },
] as const;
function formatarTickProdutividade(valor: number): string {
  return `${NUMERO_DO_EIXO.format(valor)} t/ha`;
}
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
  const referenciaBrasil = produtividade.data?.referencia_produtividade_t_ha ?? null;
  const itensBarra = useMemo<ItemRanking[]>(
    () =>
      (produtividade.data?.itens ?? [])
        .filter(
          (item) => tierFiltrado === null || tiers.get(item.territorio_id) === tierFiltrado,
        )
        .map((item) => {
          if (item.valor === null) {
            return {
              id: item.territorio_id,
              rotulo: item.nome,
              valor: null,
              ausente: true,
              destaque: item.territorio_id === PB,
              texto: "sem informação",
            };
          }
          if (referenciaBrasil === null) {
            return {
              id: item.territorio_id,
              rotulo: item.nome,
              valor: item.valor,
              destaque: item.territorio_id === PB,
              texto: formatarProdutividade(item.valor),
            };
          }
          const comparacao = compararProdutividade(item.valor, referenciaBrasil);
          const distancia = formatarProdutividade(Math.abs(comparacao.diferenca));
          return {
            id: item.territorio_id,
            rotulo: item.nome,
            valor: item.valor,
            destaque: item.territorio_id === PB,
            sentido: comparacao.sentido,
            texto: formatarProdutividade(item.valor),
            textoAcessivel: `${formatarProdutividade(item.valor)}; ${distancia} ${comparacao.sentido} da média nacional ponderada`,
          };
        }),
    [produtividade.data, tierFiltrado, tiers, referenciaBrasil],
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
  const consultasDaTela = [panorama, serie, territorios, produtividade, participacao, malha];
  const emFalha = consultasDaTela.find((consulta) => consulta.isError);
  const subtituloTabela =
    grupoMostrado === null
      ? ""
      : posicaoPB > 0 && grupoMostrado === tierDaPB
        ? `UFs de ${rotuloDoGrupo(grupoMostrado)}: a Paraíba é a ${posicaoPB}ª de ${linhasPar.length} UFs.`
        : `UFs de ${rotuloDoGrupo(grupoMostrado)}: ${linhasPar.length} UFs.`;
  const itemPBNoGrafico = itensBarra.find((item) => item.id === PB);
  const referenciaDoGrafico =
    referenciaBrasil === null
      ? undefined
      : {
          valor: referenciaBrasil,
          rotulo: `Média nacional ponderada: ${formatarProdutividade(referenciaBrasil)}`,
        };
  const textoDaReferencia =
    referenciaBrasil === null
      ? "A média nacional ponderada está sem informação; por isso, o gráfico mostra apenas os valores das UFs."
      : "Os rótulos mostram a produtividade de cada UF. A linha tracejada marca a média nacional ponderada.";
  const textoDoRecorte =
    tierFiltrado === null
      ? `As ${itensBarra.length} UFs estão ordenadas da maior para a menor produtividade.`
      : `O filtro mostra só as UFs de ${rotuloDoGrupo(tierFiltrado)} e não altera a média nacional ponderada. ${tierFiltrado === tierDaPB ? "A Paraíba pertence a esse recorte." : "A Paraíba não pertence ao porte selecionado."}`;
  const textoDaPBNoGrafico =
    itemPBNoGrafico === undefined
      ? "A Paraíba não pertence ao porte selecionado e não aparece no gráfico."
      : `A Paraíba tem ${itemPBNoGrafico.textoAcessivel ?? itemPBNoGrafico.texto}.`;
  return (
    <Pagina>
      <CabecalhoPagina
        sobretitulo="Panorama nacional"
        titulo={tituloDoAchado("Paraíba", ano, referencia, valorRef)}
      >
        <Texto>
          O gráfico sempre mostra produtividade em t/ha contra a média nacional ponderada. O filtro
          Referência não controla esse gráfico: ele altera apenas o resumo e o texto dinâmico da
          Paraíba. Indicador altera a tabela de pares, e Porte das UFs limita as barras e a tabela.
        </Texto>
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
            marcado="Medida do gráfico abaixo"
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
            outros={[
              {
                rotulo: "Área colhida",
                valor:
                  dados.area_colhida_ha === null
                    ? formatarInteiro(null)
                    : `${formatarInteiro(dados.area_colhida_ha)} ha`,
              },
            ]}
          />
          <Kpi
            rotulo={MEDIDA_DA_REF.grupo.rotuloKpi}
            valor={formatarPercentualSinal(valorDoIndicador(dados, "desvio_vs_grupo"))}
            variacao={variacaoDeDesvio(valorDoIndicador(dados, "desvio_vs_grupo"), "das UFs de porte parecido")}
          />
          <Kpi
            rotulo={MEDIDA_DA_REF.selecao.rotuloKpi}
            valor={formatarPercentualSinal(valorDoIndicador(dados, "desvio_vs_selecao"))}
            variacao={variacaoDeDesvio(valorDoIndicador(dados, "desvio_vs_selecao"), "da seleção de UFs")}
          />
          <Kpi
            rotulo={MEDIDA_DA_REF.participacao.rotuloKpi}
            valor={formatarPercentual(valorDoIndicador(dados, "participacao_regional"))}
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
            {produtividade.isPending && (
              <Carregando altura="grafico" aoTentarDeNovo={tentarDeNovo} />
            )}
            {produtividade.isSuccess && (
              <GraficoRanking
                titulo="Qual é a produtividade de cada UF em relação à média nacional?"
                subtitulo={`Produtividade = cana produzida ÷ área colhida, em ${ano}. As barras começam em zero, e o eixo mostra t/ha sem corte. ${textoDaReferencia} ${textoDoRecorte}`}
                alt={`Barras horizontais da produtividade por UF em ${ano}, com escala iniciada em zero. ${referenciaBrasil === null ? "A média nacional ponderada está sem informação." : `A média nacional ponderada é ${formatarProdutividade(referenciaBrasil)}.`} ${textoDaPBNoGrafico} ${textoDoRecorte}`}
                unidade="Produtividade e diferença para a média nacional"
                colunaRotulo="UF"
                itens={itensBarra}
                cor={referenciaBrasil === null ? "neutra" : "sinal"}
                referencia={referenciaDoGrafico}
                formatarTick={formatarTickProdutividade}
                aoSelecionar={abrirUF}
                clicavel="Clique em uma barra para abrir o detalhe da UF. O ano, a referência e a janela são mantidos."
                fonteTexto={FONTE_PAM}
                legenda={
                  referenciaBrasil === null ? undefined : (
                    <LegendaGrafico
                      titulo="Cor das barras"
                      itens={LEGENDA_PRODUTIVIDADE}
                      forma="linha"
                    />
                  )
                }
                nota="Média nacional ponderada = produção total das UFs com dados ÷ área colhida total dessas UFs. Não é a média simples das produtividades. O filtro de porte não muda essa referência."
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
