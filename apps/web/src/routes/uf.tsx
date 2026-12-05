import { rotuloDoGrupo } from "@/lib/rotulos";
import { FONTE_PAM, FONTE_SENSIBILIDADE } from "@/lib/fontes";
import { useCallback, useMemo, useState } from "react";
import { Carregando, ErroCarga, EstadoAusente } from "@/components/dados/estado-consulta";
import { DefinicoesDaTela } from "@/components/dados/definicoes-da-tela";
import { EstadoDaVisao } from "@/components/dados/estado-da-visao";
import { InterpretacaoModelo } from "@/components/dados/interpretacao-modelo";
import { Kpi } from "@/components/dados/kpi";
import { LinkRota } from "@/components/dados/link-rota";
import { PainelInsights } from "@/components/dados/painel-insights";
import { CabecalhoPagina } from "@/components/ui/cabecalho-pagina";
import { Card } from "@/components/ui/card";
import { Fila, ListaFila } from "@/components/ui/fila";
import { Grade } from "@/components/ui/grade";
import { GraficoInclinacao, PALAVRA_CLASSE } from "@/components/ui/grafico-inclinacao";
import { GraficoDispersao } from "@/components/ui/grafico-dispersao";
import { GraficoMapa } from "@/components/ui/grafico-mapa";
import { GraficoMultiplos, type PainelMultiplo } from "@/components/ui/grafico-multiplos";
import { GraficoRanking, type ItemRanking } from "@/components/ui/grafico-ranking";
import { GraficoSlope } from "@/components/ui/grafico-slope";
import { faixaDeOscilacao } from "@/lib/faixa";
import { GraficoSerieAnual } from "@/components/ui/grafico-serie-anual";
import { Pagina } from "@/components/ui/pagina";
import { Pilha } from "@/components/ui/pilha";
import { Secao } from "@/components/ui/secao";
import { Texto } from "@/components/ui/texto";
import { VerMais } from "@/components/ui/ver-mais";
import { ErroApi } from "@/lib/api";
import type { Janela, Ref } from "@/lib/busca";
import {
  useTentarDeNovo,
  useInsights,
  useMalha,
  usePanorama,
  useRanking,
  useSerie,
  useSeries,
  useSensibilidadeMix,
  useTendencias,
  useTerritorios,
} from "@/lib/consultas";
import {
  formatarDiferencaProdutividade,
  formatarInteiro,
  formatarNumeroCurto,
  formatarPercentual,
  formatarPercentualSinal,
  formatarProdutividade,
} from "@/lib/formato";
import { linhasDeInclinacao } from "@/lib/inclinacao";
import { formatarReaisPorTonelada } from "@/lib/mercado";
import { CORTES_PRODUTIVIDADE, areasDoMapa } from "@/lib/mapa";
import { descricaoDosPontos, textoDaSensibilidade } from "@/lib/sensibilidade";
import { linhasDoGrupo } from "@/lib/slope";
import { lerTendencia, resumirTendencias } from "@/lib/tendencias";
import { useBuscaAtual, useIrPara } from "@/lib/navegacao";
import {
  ANO_DIVISAO_EXPLORATORIA,
  MEDIDA_DA_REF,
  diferencaParaAnoAnterior,
  mediaPorFase,
  estadoDaSituacao,
  nomeCurto,
  posicaoNoGrupo,
  tituloDoAchado,
  valorDoIndicador,
} from "@/lib/pam";
const ANO_MIN_SERIE = 2003;
const ROTULOS_NO_MAPA = 5;
function mensagemDe(erro: unknown): string | undefined {
  return erro instanceof ErroApi ? erro.message : undefined;
}
function ordinal(posicao: number, total: number): string {
  return `${posicao}º de ${total}`;
}
export function TelaUF({ sigla, ano, meta }: { sigla: string; ano: number; meta?: number }) {
  const busca = useBuscaAtual();
  const tentarDeNovo = useTentarDeNovo();
  const irPara = useIrPara();
  const referencia: Ref = busca.ref ?? "grupo";
  const janela: Janela = busca.janela ?? 10;
  const medida = MEDIDA_DA_REF[referencia];
  const ehPB = sigla === "PB";
  const territorios = useTerritorios("uf");
  const alvo = territorios.data?.territorios.find((item) => item.uf === sigla);
  const territorio = alvo?.territorio_id ?? "";
  const nome = alvo?.nome ?? sigla;
  const panorama = usePanorama(territorio, ano);
  const panoramaPB = usePanorama("uf:25", ano);
  const serie = useSerie(territorio, "produtividade_t_ha");
  const nivelSuavizado = useSerie(territorio, "nivel_suavizado_t_ha");
  const oscilacao = useSerie(territorio, "oscilacao_t_ha");
  const ranking = useRanking("uf", "produtividade_ponderada", ano);
  const insights = useInsights(territorio, ano, referencia);
  const microAtual = useRanking("microrregiao", "produtividade_ponderada", ano, "PB");
  const anoBase = Math.max(ANO_MIN_SERIE, ano - (janela - 1));
  const [barrasAbertas, setBarrasAbertas] = useState(false);
  const [quadrosAbertos, setQuadrosAbertos] = useState(false);
  const [sensibilidadeAberta, setSensibilidadeAberta] = useState(false);
  const microBase = useRanking(
    "microrregiao",
    "produtividade_ponderada",
    anoBase,
    "PB",
    ehPB && barrasAbertas,
  );
  const territoriosMicro = useTerritorios("microrregiao", "PB");
  const rankingInicio = useRanking("uf", "produtividade_ponderada", ANO_DIVISAO_EXPLORATORIA);
  const malhaMicro = useMalha("microrregiao", "PB");
  const idsMicro = useMemo(
    () => (ehPB ? (microAtual.data?.itens ?? []).map((item) => item.territorio_id) : []),
    [ehPB, microAtual.data],
  );
  const seriesMicro = useSeries(idsMicro, "produtividade_t_ha", quadrosAbertos);
  const tendenciasMicro = useTendencias("microrregiao", "PB", janela, ehPB && quadrosAbertos);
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
  const dados = panorama.data;
  const valorRef = valorDoIndicador(dados, medida.id);
  const produtividade = valorDoIndicador(dados, "produtividade_ponderada");
  const produtividadePB = valorDoIndicador(panoramaPB.data, "produtividade_ponderada");
  const tierDoAlvo = alvo?.tier ?? null;
  const posicao = posicaoNoGrupo(territorio, tierDoAlvo, ranking.data?.itens ?? [], pares);
  const faixa = useMemo(
    () => faixaDeOscilacao(nivelSuavizado.data?.pontos, oscilacao.data?.pontos),
    [nivelSuavizado.data, oscilacao.data],
  );
  const pontos = useMemo(
    () => (serie.data?.pontos ?? []).map((ponto) => ({ ano: ponto.ano, valor: ponto.valor, situacao: ponto.situacao })),
    [serie.data],
  );
  const fases = useMemo(() => mediaPorFase(pontos), [pontos]);
  const destaque = useMemo(() => {
    const ponto = pontos.find((item) => item.ano === ano);
    if (ponto === undefined || ponto.valor === null) return undefined;
    return { ano, rotulo: `${ano}: ${formatarProdutividade(ponto.valor)}` };
  }, [pontos, ano]);
  const marco = useMemo(
    () => ({ ano: ANO_DIVISAO_EXPLORATORIA, rotulo: "2013: divisão exploratória" }),
    [],
  );
  const variacao = diferencaParaAnoAnterior(pontos, ano);
  const pontoAno = pontos.find((item) => item.ano === ano)?.valor ?? null;
  const maiorOutroAno = Math.max(
    ...pontos.filter((item) => item.ano !== ano && item.valor !== null).map((item) => item.valor as number),
    Number.NEGATIVE_INFINITY,
  );
  const ehPontoIsolado = pontoAno !== null && pontoAno > maiorOutroAno;
  const linhasInclinacao = useMemo(
    () => linhasDeInclinacao(serie.data?.tendencias, janela),
    [serie.data, janela],
  );
  const nomesMicro = useMemo(
    () => new Map((territoriosMicro.data?.territorios ?? []).map((item) => [item.territorio_id, item])),
    [territoriosMicro.data],
  );
  const itensNivel = useMemo<ItemRanking[]>(
    () =>
      (microAtual.data?.itens ?? []).map((item) => {
        const estado = estadoDaSituacao(item.situacao, item.valor);
        return {
          id: item.territorio_id,
          rotulo: nomeCurto(item.nome),
          valor: estado.valor,
          ausente: estado.ausente,
          texto: estado.texto ?? formatarProdutividade(item.valor),
        };
      }),
    [microAtual.data],
  );
  const itensMudanca = useMemo<ItemRanking[]>(() => {
    const base = new Map((microBase.data?.itens ?? []).map((item) => [item.territorio_id, item.valor]));
    const lista: ItemRanking[] = [];
    for (const item of microAtual.data?.itens ?? []) {
      const antes = base.get(item.territorio_id) ?? null;
      if (item.valor === null || antes === null) continue;
      const diferenca = item.valor - antes;
      lista.push({
        id: item.territorio_id,
        rotulo: nomeCurto(item.nome),
        valor: diferenca,
        texto: formatarDiferencaProdutividade(diferenca),
      });
    }
    return lista.sort((a, b) => (b.valor ?? 0) - (a.valor ?? 0));
  }, [microAtual.data, microBase.data]);
  const abrirMicro = useCallback(
    (id: string) => irPara("microrregiao", `/microrregiao/${id.replace("microrregiao:", "")}`),
    [irPara],
  );
  const maisProdutivas = useMemo(
    () =>
      new Set(
        (microAtual.data?.itens ?? [])
          .filter((item) => item.valor !== null)
          .sort((a, b) => (b.valor ?? 0) - (a.valor ?? 0))
          .slice(0, ROTULOS_NO_MAPA)
          .map((item) => item.territorio_id),
      ),
    [microAtual.data],
  );
  const areasMicro = useMemo(
    () =>
      areasDoMapa(malhaMicro.data?.areas ?? [], microAtual.data?.itens ?? [], {
        nomeCurto,
        rotuloNoMapa: (id, nome) => (maisProdutivas.has(id) ? nome : undefined),
      }),
    [malhaMicro.data, microAtual.data, maisProdutivas],
  );
  const linhasSlope = linhasDoGrupo(
    pares,
    tierDoAlvo,
    rankingInicio.data?.itens ?? [],
    ranking.data?.itens ?? [],
  );
  const linhaDoAlvo = linhasSlope.find((item) => item.id === territorio);
  const abrirUFdoGrupo = useCallback(
    (id: string) => {
      const sigla = pares.find((par) => par.id === id)?.sigla;
      if (sigla !== undefined && sigla !== "") irPara("uf", `/uf/${sigla}`);
    },
    [pares, irPara],
  );
  const sensibilidade = useSensibilidadeMix("PB", ehPB && sensibilidadeAberta);
  const textoSensibilidade = useMemo(
    () =>
      sensibilidade.data === undefined
        ? undefined
        : textoDaSensibilidade(sensibilidade.data, "Paraíba"),
    [sensibilidade.data],
  );
  const pontosSensibilidade = useMemo(
    () =>
      (sensibilidade.data?.safras ?? []).map((safra, indice, todas) => ({
        id: safra.safra,
        rotulo: safra.safra,
        x: safra.preco_reais_t,
        y: safra.share_atr_acucar,
        destacar:
          indice === todas.length - 1 ||
          safra.share_atr_acucar === Math.max(...todas.map((item) => item.share_atr_acucar)) ||
          safra.preco_reais_t === Math.max(...todas.map((item) => item.preco_reais_t)),
      })),
    [sensibilidade.data],
  );
  const faixaSensibilidade = useMemo(
    () =>
      (sensibilidade.data?.faixa ?? []).map((ponto) => ({
        x: ponto.preco_reais_t,
        central: ponto.central,
        inferior: ponto.inferior,
        superior: ponto.superior,
      })),
    [sensibilidade.data],
  );
  const tendenciasPorId = useMemo(
    () => new Map((tendenciasMicro.data?.itens ?? []).map((item) => [item.territorio_id, item])),
    [tendenciasMicro.data],
  );
  const paineisMicro = useMemo<PainelMultiplo[]>(
    () =>
      idsMicro.flatMap((id, indice) => {
        const dadosDaSerie = seriesMicro[indice]?.data;
        const item = microAtual.data?.itens.find((candidato) => candidato.territorio_id === id);
        if (dadosDaSerie === undefined || item === undefined) return [];
        if (!dadosDaSerie.pontos.some((ponto) => ponto.valor !== null)) return [];
        const tendencia = tendenciasPorId.get(id);
        const leitura = tendencia === undefined ? undefined : lerTendencia(tendencia, janela);
        return [
          {
            id,
            rotulo: nomeCurto(item.nome),
            classe: leitura?.classe ?? "indefinida",
            leitura: leitura?.resumo,
            aviso: leitura?.avisos.join(" "),
            pontos: dadosDaSerie.pontos.map((ponto) => ({ ano: ponto.ano, valor: ponto.valor })),
          },
        ];
      }),
    [idsMicro, seriesMicro, microAtual.data, janela, tendenciasPorId],
  );
  const semSerieMicro = useMemo(
    () =>
      (microAtual.data?.itens ?? [])
        .filter((item) => !paineisMicro.some((painel) => painel.id === item.territorio_id))
        .map((item) => nomeCurto(item.nome)),
    [microAtual.data, paineisMicro],
  );
  const microEmCarga =
    ehPB &&
    quadrosAbertos &&
    (seriesMicro.some((consulta) => consulta.isPending) ||
      tendenciasMicro.isPending ||
      microAtual.isPending);
  const slopePronto = rankingInicio.isSuccess && ranking.isSuccess && territorios.isSuccess;
  const ufInexistente = territorios.isSuccess && alvo === undefined;
  const consultasDaTela = [
    territorios,
    panorama,
    serie,
    insights,
    rankingInicio,
    ...(ehPB ? [microAtual, malhaMicro] : []),
    ...(ehPB && barrasAbertas ? [microBase] : []),
    ...(ehPB && quadrosAbertos ? [...seriesMicro, tendenciasMicro] : []),
  ];
  const emFalha = ufInexistente ? undefined : consultasDaTela.find((consulta) => consulta.isError);
  const sufixoInclinacao = `${janela} anos`;
  const graficoInclinacao = (
    <>
      {serie.isPending && <Carregando altura="grafico" aoTentarDeNovo={tentarDeNovo} />}
      {serie.isSuccess && (
        <GraficoInclinacao
          titulo={`A tendência dos últimos ${sufixoInclinacao} é de alta, ou a margem de incerteza inclui zero?`}
          subtitulo="Inclinação em t/ha por ano, com a margem de incerteza. Estável quer dizer que a margem inclui zero: não há base para afirmar alta ou queda."
          alt={`Inclinação da produtividade de ${nome} na janela de ${sufixoInclinacao}: ${linhasInclinacao.map((linha) => `${linha.rotulo}, ${PALAVRA_CLASSE[linha.classe]}`).join("; ")}.`}
          unidade="t/ha por ano"
          linhas={linhasInclinacao}
          fonteTexto={`${FONTE_PAM} Janela escolhida na barra de filtros.`}
        />
      )}
    </>
  );
  return (
    <Pagina>
      <LinkRota destino="panorama" tamanho="pequeno">
        Início
      </LinkRota>
      <CabecalhoPagina
        sobretitulo="Detalhe da UF"
        titulo={tituloDoAchado(nome, ano, referencia, valorRef)}
      >
        <p>
          {dados?.quantidade_produzida_t === null || dados === undefined
            ? ""
            : `Produção de ${formatarInteiro(dados.quantidade_produzida_t)} t em ${formatarInteiro(dados.area_colhida_ha)} ha colhidos. `}
          Medida em uso: {medida.eixo}.
        </p>
      </CabecalhoPagina>
      {ufInexistente && (
        <EstadoAusente titulo={`Não encontramos a UF ${sigla}`}>
          <p>Confira a sigla no endereço ou escolha a UF no gráfico do Panorama.</p>
          <LinkRota destino="panorama">Ir para o Panorama</LinkRota>
        </EstadoAusente>
      )}
      {emFalha !== undefined && (
        <ErroCarga
          mensagem={mensagemDe(emFalha.error)}
          aoTentarDeNovo={tentarDeNovo}
        />
      )}
      {(panorama.isPending || territorios.isPending) && !ufInexistente && (
        <Carregando aoTentarDeNovo={tentarDeNovo} />
      )}
      {dados !== undefined && (
        <Grade colunas="indicadores">
          <Kpi
            rotulo={`Produtividade (${nome})`}
            valor={formatarProdutividade(produtividade)}
            variacao={
              variacao === undefined
                ? undefined
                : {
                    valor: variacao.diferenca,
                    texto: formatarDiferencaProdutividade(variacao.diferenca),
                    contexto: ` contra ${variacao.anterior}`,
                  }
            }
            detalhe={
              ehPB
                ? undefined
                : { rotulo: "Paraíba", valor: formatarProdutividade(produtividadePB) }
            }
          />
          <Kpi
            rotulo={medida.rotuloKpi}
            valor={
              medida.comSinal ? formatarPercentualSinal(valorRef) : formatarPercentual(valorRef)
            }
            variacao={
              !medida.comSinal || valorRef === null
                ? undefined
                : {
                    valor: valorRef,
                    texto: valorRef > 0 ? "acima" : valorRef < 0 ? "abaixo" : "igual",
                    contexto: ` ${medida.curto}`,
                    palavra: valorRef > 0 ? "Acima: " : valorRef < 0 ? "Abaixo: " : "Igual: ",
                  }
            }
            detalhe={
              !ehPB
                ? {
                    rotulo: "Paraíba",
                    valor: medida.comSinal
                      ? formatarPercentualSinal(valorDoIndicador(panoramaPB.data, medida.id))
                      : formatarPercentual(valorDoIndicador(panoramaPB.data, medida.id)),
                  }
                : undefined
            }
          />
          <Kpi
            rotulo="Posição entre as UFs de porte parecido"
            valor={posicao === undefined ? "sem grupo" : ordinal(posicao.posicao, posicao.total)}
            detalhe={{ rotulo: "Porte", valor: rotuloDoGrupo(alvo?.tier ?? null) }}
          />
          <Kpi
            rotulo="Açúcar no ATR"
            valor={formatarPercentual(valorDoIndicador(dados, "share_atr_acucar"))}
            detalhe={{
              rotulo: "Etanol",
              valor: formatarPercentual(valorDoIndicador(dados, "share_atr_etanol")),
            }}
          />
          {meta !== undefined && (
            <Kpi
              rotulo="Diferença para a meta"
              valor={
                produtividade === null
                  ? formatarPercentual(null)
                  : formatarDiferencaProdutividade(produtividade - meta)
              }
              detalhe={{ rotulo: "Meta", valor: formatarProdutividade(meta) }}
            />
          )}
        </Grade>
      )}
      <PainelInsights
        insights={insights.data}
        carregando={insights.isPending && territorio !== ""}
        aoTentarDeNovo={tentarDeNovo}
      />
      <Secao rotulo="Evidência">
        <Grade colunas="pares">
          <Card>
            {serie.isPending && <Carregando altura="grafico" aoTentarDeNovo={tentarDeNovo} />}
            {serie.isSuccess && (
              <>
                <GraficoSerieAnual
                  titulo={`A produtividade melhorou entre as fases ou ${ano} é um ponto isolado?`}
                  subtitulo={`Produtividade (t/ha) por ano, ligada por linhas retas, sem suavização. A divisão em ${ANO_DIVISAO_EXPLORATORIA} é exploratória: os testes não confirmam uma quebra.`}
                  alt={`Linha da produtividade de ${nome} de ${pontos[0]?.ano ?? ""} a ${pontos[pontos.length - 1]?.ano ?? ""}, com a média de cada fase${faixa === undefined ? "" : ", a faixa de oscilação típica"} e ${ano} em destaque${pontoAno === null ? "" : `, ${formatarProdutividade(pontoAno)}`}.`}
                  unidade="t/ha"
                  rotuloSerie={nome}
                  pontos={pontos}
                  fases={fases}
                  marco={marco}
                  destaque={destaque}
                  faixa={faixa}
                  formatarValor={formatarProdutividade}
                  fonteTexto={FONTE_PAM}
                  nota={
                    ehPontoIsolado
                      ? `${ano} fica acima de todos os outros anos da série. É um ponto isolado: os dados não permitem afirmar novo patamar.`
                      : undefined
                  }
                />
              </>
            )}
          </Card>
          {ehPB ? (
            <Card>
              {(malhaMicro.isPending || microAtual.isPending) && (
                <Carregando altura="grafico" aoTentarDeNovo={tentarDeNovo} />
              )}
              {malhaMicro.isSuccess && microAtual.isSuccess && (
                <GraficoMapa
                  titulo="Onde ficam as microrregiões mais produtivas da Paraíba?"
                  subtitulo={`Produtividade por microrregião em ${ano} (t/ha). Quanto mais escuro o verde, maior a produtividade.`}
                  alt={`Mapa das microrregiões da Paraíba colorido pela produtividade em ${ano}. A tabela traz o valor de cada microrregião.`}
                  unidade="Produtividade (t/ha)"
                  colunaRotulo="Microrregião"
                  areas={areasMicro}
                  cortes={CORTES_PRODUTIVIDADE}
                  tituloLegenda="Produtividade (t/ha)"
                  rotuloSemProducao="sem produção de cana"
                rotuloAusente="sem informação"
                  aoSelecionar={abrirMicro}
                  clicavel="Clique em uma microrregião para abrir o detalhe."
                  fonteTexto={`${FONTE_PAM} ${malhaMicro.data.atribuicao}`}
                  nota="Por que um mapa: mostra onde a produtividade alta se concentra. Os cinco mais produtivos têm o nome no mapa. Os outros nomes e os valores exatos estão na tabela e no balão ao passar o mouse."
                  altura={380}
                />
              )}
            </Card>
          ) : (
            <Card>{graficoInclinacao}</Card>
          )}
        </Grade>
      </Secao>
      <Secao rotulo="Comparações">
        <Grade colunas="fichas">
          <Card>
            {(rankingInicio.isPending || ranking.isPending || territorios.isPending) && (
              <Carregando altura="grafico" aoTentarDeNovo={tentarDeNovo} />
            )}
            {slopePronto && ano <= ANO_DIVISAO_EXPLORATORIA && (
              <Texto tom="secundario">
                Escolha um ano depois de {ANO_DIVISAO_EXPLORATORIA} na barra de filtros para ver
                quem ganhou ou perdeu posição.
              </Texto>
            )}
            {slopePronto && ano > ANO_DIVISAO_EXPLORATORIA && linhasSlope.length === 0 && (
              <Texto tom="secundario">
                Esta UF não tem grupo de porte definido, então não há pares para comparar.
              </Texto>
            )}
            {slopePronto && ano > ANO_DIVISAO_EXPLORATORIA && linhasSlope.length > 0 && (
              <GraficoSlope
                titulo={`Quem ganhou ou perdeu posição desde ${ANO_DIVISAO_EXPLORATORIA}?`}
                subtitulo={`Produtividade (t/ha) em ${ANO_DIVISAO_EXPLORATORIA} e em ${ano} entre as UFs de ${rotuloDoGrupo(tierDoAlvo)}. ${nome} tem o traço mais grosso. ${ANO_DIVISAO_EXPLORATORIA} é só uma divisão exploratória para comparar duas épocas.`}
                alt={`Gráfico de inclinação de ${ANO_DIVISAO_EXPLORATORIA} a ${ano} com ${linhasSlope.length} UFs de ${rotuloDoGrupo(tierDoAlvo)}. ${nome} ${linhaDoAlvo?.posicaoInicio == null || linhaDoAlvo.posicaoFim == null ? "não tem os dois anos" : `foi da ${linhaDoAlvo.posicaoInicio}ª para a ${linhaDoAlvo.posicaoFim}ª posição`}.`}
                anoInicial={ANO_DIVISAO_EXPLORATORIA}
                anoFinal={ano}
                linhas={linhasSlope}
                destaque={territorio}
                formatarValor={formatarNumeroCurto}
                aoSelecionar={abrirUFdoGrupo}
                clicavel="Clique em uma linha para abrir o detalhe da UF."
                fonteTexto={FONTE_PAM}
                nota="Por que este gráfico: compara só dois momentos e mostra quem trocou de lugar. Linhas que se cruzam indicam troca de posição. UFs sem valor em um dos dois anos ficam fora do desenho e aparecem na tabela."
              />
            )}
          </Card>
        {ehPB ? (
          <Card espaco="compacto">
            <Texto tom="secundario">Abra uma microrregião ou veja onde está a base de cana entre os municípios.</Texto>
            <ListaFila
              direcao="coluna"
              rotulo="Microrregiões da Paraíba"
              itens={(microAtual.data?.itens ?? []).map((item) => ({
                id: item.territorio_id,
                conteudo: (
                  <LinkRota destino="microrregiao" cod={item.territorio_id.replace("microrregiao:", "")}>
                    Microrregião de {nomeCurto(nomesMicro.get(item.territorio_id)?.nome ?? item.nome)}
                  </LinkRota>
                ),
              }))}
            />
            <LinkRota destino="municipios" variante="contorno">
              Ver os municípios
            </LinkRota>
          </Card>
        ) : (
          <Card espaco="compacto">
            <Texto tom="secundario">
              Microrregiões e municípios existem só para a Paraíba nesta versão.
            </Texto>
            <LinkRota destino="uf" sigla="PB" variante="contorno">
              Ver a Paraíba
            </LinkRota>
          </Card>
        )}
        </Grade>
      </Secao>
      {ehPB && (
        <Secao rotulo="Ver mais">
          <VerMais
            titulo="Tendência recente da Paraíba"
            descricao="A inclinação da produtividade nos últimos anos."
          >
            {graficoInclinacao}
          </VerMais>
          <VerMais
            titulo="Microrregiões em barras"
            descricao="Quais produzem mais e quais ganharam ou perderam produtividade."
            aoAbrir={() => setBarrasAbertas(true)}
          >
            <Grade colunas="pares">
              <Pilha>
                {microAtual.isPending && (
                  <Carregando altura="grafico" aoTentarDeNovo={tentarDeNovo} />
                )}
                {microAtual.isSuccess && (
                  <GraficoRanking
                    titulo="Quais microrregiões da Paraíba têm a maior produtividade?"
                    subtitulo={`Produtividade em ${ano} (t/ha). A linha tracejada marca a Paraíba.`}
                    alt={`Barras horizontais das microrregiões da Paraíba por produtividade em ${ano}, da maior para a menor. Paraíba: ${formatarProdutividade(produtividade)}.`}
                    unidade="t/ha"
                    colunaRotulo="Microrregião"
                    itens={itensNivel}
                    cor="marca"
                    referencia={
                      produtividade === null
                        ? undefined
                        : { valor: produtividade, rotulo: `Paraíba ${formatarProdutividade(produtividade)}` }
                    }
                    aoSelecionar={abrirMicro}
                    clicavel="Clique em uma barra para abrir a microrregião."
                    fonteTexto={FONTE_PAM}
                  />
                )}
              </Pilha>
              <Pilha>
                {(microAtual.isPending || microBase.isPending) && (
                  <Carregando altura="grafico" aoTentarDeNovo={tentarDeNovo} />
                )}
                {microAtual.isSuccess && microBase.isSuccess && (
                  <GraficoRanking
                    titulo={`Quais microrregiões ganharam ou perderam produtividade desde ${anoBase}?`}
                    subtitulo={`Diferença em t/ha entre ${anoBase} e ${ano}, janela de ${janela} anos. Um ano isolado pode distorcer a diferença.`}
                    nota="Ficam fora as microrregiões sem produção ou sem informação em um dos dois anos."
                    alt={`Barras divergentes da diferença de produtividade das microrregiões da Paraíba entre ${anoBase} e ${ano}. Barras à direita do zero ganharam, à esquerda perderam.`}
                    unidade="diferença em t/ha"
                    colunaRotulo="Microrregião"
                    itens={itensMudanca}
                    divergente
                    cor="sinal"
                    eixo={{ esquerda: "perdeu", direita: "ganhou" }}
                    aoSelecionar={abrirMicro}
                    clicavel="Clique em uma barra para abrir a microrregião."
                    fonteTexto={FONTE_PAM}
                  />
                )}
              </Pilha>
            </Grade>
          </VerMais>
          <VerMais
            titulo="Microrregiões em quadros pequenos"
            descricao="A linha de cada microrregião ao longo dos anos, todas na mesma escala."
            aoAbrir={() => setQuadrosAbertos(true)}
          >
            <Pilha>
              {microEmCarga && <Carregando altura="grafico" aoTentarDeNovo={tentarDeNovo} />}
              {!microEmCarga && microAtual.isSuccess && serie.isSuccess && paineisMicro.length > 0 && (
                <GraficoMultiplos
                  titulo="Quais microrregiões ganham ou perdem de forma consistente?"
                  subtitulo={`Produtividade (t/ha) de cada microrregião, de ${pontos[0]?.ano ?? ANO_MIN_SERIE} a ${pontos[pontos.length - 1]?.ano ?? ano}. Todos os quadros usam a mesma escala. A linha tracejada cinza é a Paraíba e a vertical marca ${ANO_DIVISAO_EXPLORATORIA}, uma divisão exploratória.`}
                  alt={`${paineisMicro.length} quadros pequenos, um por microrregião da Paraíba, com a produtividade ao longo dos anos na mesma escala. A palavra em cada quadro diz se a tendência dos últimos ${janela} anos sobe, é estável ou cai.`}
                  unidade="t/ha"
                  paineis={paineisMicro}
                  referencia={{ rotulo: "Paraíba", pontos }}
                  anoInicial={pontos[0]?.ano ?? ANO_MIN_SERIE}
                  anoFinal={pontos[pontos.length - 1]?.ano ?? ano}
                  anoMarco={ANO_DIVISAO_EXPLORATORIA}
                  janela={janela}
                  formatarValor={formatarProdutividade}
                  aoSelecionar={abrirMicro}
                  clicavel="Clique em um quadro para abrir a microrregião."
                  fonteTexto={`${FONTE_PAM} Janela escolhida na barra de filtros.`}
                  nota={`Por que quadros pequenos: com a mesma escala em todos, dá para comparar o formato das linhas sem misturar as séries em um só gráfico. Sem produção de cana: ${semSerieMicro.length === 0 ? "nenhuma" : semSerieMicro.join(", ")}.`}
                />
              )}
              {!microEmCarga && tendenciasMicro.isSuccess && (
                <InterpretacaoModelo
                  diz={[
                    resumirTendencias(tendenciasMicro.data.itens, janela),
                    "Sobe ou cai só quando a margem de incerteza fica toda de um lado do zero. Estável quer dizer que os dados não permitem afirmar nem uma coisa nem outra.",
                  ]}
                  naoDiz={[
                    "Não diz que a produtividade vai continuar nesse ritmo. O CanaVis não faz previsão.",
                    "Não explica o motivo da subida ou da queda, como clima, variedade ou manejo.",
                    `Com ${janela} anos de dados, um ano muito bom ou muito ruim pesa bastante. Quando isso muda o resultado, o app avisa na tabela.`,
                    "Estável não é o mesmo que sem mudança: é falta de evidência para afirmar mudança.",
                  ]}
                />
              )}
            </Pilha>
          </VerMais>
          <VerMais
            titulo="Preço do açúcar e fatia de açúcar"
            descricao="Se a fatia de açúcar da Paraíba acompanha o preço do açúcar em reais. Análise exploratória."
            aoAbrir={() => setSensibilidadeAberta(true)}
          >
            <Pilha>
              {sensibilidade.isPending && (
                <Carregando altura="grafico" aoTentarDeNovo={tentarDeNovo} />
              )}
              {sensibilidade.isError && (
                <ErroCarga
                  mensagem={mensagemDe(sensibilidade.error)}
                  aoTentarDeNovo={tentarDeNovo}
                />
              )}
              {sensibilidade.isSuccess && sensibilidade.data.status !== "ok" && (
                <Texto role="status">
                  {sensibilidade.data.status === "mercado_indisponivel"
                    ? "Os preços do açúcar e do dólar estão fora do ar neste momento, então não dá para fazer esta análise agora."
                    : "Não há safras suficientes com preço e fatia de açúcar para esta análise."}
                </Texto>
              )}
              {sensibilidade.isSuccess && sensibilidade.data.status === "ok" && (
                <>
                  <GraficoDispersao
                    titulo="A fatia de açúcar da Paraíba sobe quando o açúcar vale mais em reais?"
                    subtitulo="Cada ponto é uma safra. Eixo horizontal: preço médio do açúcar em reais por tonelada nos 12 meses antes da safra. Eixo vertical: parte do ATR que virou açúcar, e não etanol, segundo a estimativa da Conab para cada safra."
                    alt={`Gráfico de pontos com ${pontosSensibilidade.length} safras da Paraíba, de ${pontosSensibilidade[0]?.rotulo ?? ""} a ${pontosSensibilidade[pontosSensibilidade.length - 1]?.rotulo ?? ""}, ligando o preço do açúcar em reais à fatia de açúcar no ATR, que é a estimativa da Conab em cada safra. ${descricaoDosPontos(sensibilidade.data)}`}
                    rotuloX="Preço do açúcar (R$/t)"
                    rotuloY="Açúcar no ATR, estimativa da Conab (%)"
                    legendaDosPontos="Todos os pontos são estimativas da Conab. A fonte não separa safras já fechadas das ainda estimadas, e por isso nenhum ponto aparece como realizado."
                    colunaRotulo="Safra"
                    pontos={pontosSensibilidade}
                    faixa={faixaSensibilidade}
                    rotuloFaixa="onde a reta poderia estar, considerando só as safras disponíveis"
                    formatarX={formatarReaisPorTonelada}
                    formatarY={formatarPercentual}
                    fonteTexto={FONTE_SENSIBILIDADE}
                    nota="Por que pontos: a pergunta é se duas medidas andam juntas, e cada safra é uma observação. O preço é o mundial do açúcar bruto, em reais de cada época, e não o que a usina recebe. A bolsa ICE da tela Mercado só tem dados aqui desde 2016, poucas safras para esta conta."
                  />
                  {textoSensibilidade !== undefined && (
                    <InterpretacaoModelo
                      diz={textoSensibilidade.diz}
                      naoDiz={textoSensibilidade.naoDiz}
                    />
                  )}
                </>
              )}
            </Pilha>
          </VerMais>
        </Secao>
      )}
      <Secao rotulo="Detalhe">
        <Card espaco="compacto">
          <Texto tom="secundario">
            Teste uma meta ou o preço do açúcar em reais, ou veja os casos para levar à reunião.
          </Texto>
          <Fila>
            <LinkRota destino="cenarios" variante="contorno">
              Simular cenários
            </LinkRota>
            <LinkRota destino="prioridades" variante="contorno">
              Ver os casos prioritários
            </LinkRota>
          </Fila>
        </Card>
      </Secao>
      <DefinicoesDaTela rota="uf" />
      <EstadoDaVisao rota="uf" busca={busca} />
    </Pagina>
  );
}
