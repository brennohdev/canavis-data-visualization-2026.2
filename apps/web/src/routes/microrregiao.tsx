import { FONTE_PAM } from "@/lib/fontes";
import { useCallback, useMemo } from "react";
import { Carregando, ErroCarga, EstadoAusente } from "@/components/dados/estado-consulta";
import { DefinicoesDaTela } from "@/components/dados/definicoes-da-tela";
import { EstadoDaVisao } from "@/components/dados/estado-da-visao";
import { InterpretacaoModelo } from "@/components/dados/interpretacao-modelo";
import { Kpi } from "@/components/dados/kpi";
import { Legenda, ItemLegenda } from "@/components/dados/legenda";
import { LinkRota } from "@/components/dados/link-rota";
import { PainelInsights } from "@/components/dados/painel-insights";
import { TabelaMunicipios } from "@/components/dados/tabela-municipios";
import { CabecalhoPagina } from "@/components/ui/cabecalho-pagina";
import { Card } from "@/components/ui/card";
import { Grade } from "@/components/ui/grade";
import { GraficoInclinacao, PALAVRA_CLASSE } from "@/components/ui/grafico-inclinacao";
import { GraficoRanking, type ItemRanking } from "@/components/ui/grafico-ranking";
import { faixaDeOscilacao } from "@/lib/faixa";
import { GraficoSerieAnual } from "@/components/ui/grafico-serie-anual";
import { Pagina } from "@/components/ui/pagina";
import { Secao } from "@/components/ui/secao";
import { Texto } from "@/components/ui/texto";
import { ErroApi } from "@/lib/api";
import type { Janela, Ref } from "@/lib/busca";
import {
  useTentarDeNovo,
  useInsights,
  useMunicipios,
  usePanorama,
  useSerie,
  useTendencias,
  useTerritorios,
} from "@/lib/consultas";
import {
  formatarDiferencaProdutividade,
  formatarHectares,
  formatarInteiro,
  formatarPercentual,
  formatarProdutividade,
} from "@/lib/formato";
import { linhasDeInclinacao } from "@/lib/inclinacao";
import { lerTendencia } from "@/lib/tendencias";
import { useBuscaAtual, useIrPara } from "@/lib/navegacao";
import {
  MINIMO_PRODUTORES,
  diferencaParaAnoAnterior,
  nomeCurto,
  valorDoIndicador,
} from "@/lib/pam";
export function TelaMicrorregiao({ cod, ano, referencia }: { cod: string; ano: number; referencia: Ref }) {
  const busca = useBuscaAtual();
  const tentarDeNovo = useTentarDeNovo();
  const irPara = useIrPara();
  const janela: Janela = busca.janela ?? 10;
  const territorio = `microrregiao:${cod}`;
  const nomes = useTerritorios("microrregiao", "PB");
  const nome = nomeCurto(nomes.data?.territorios.find((item) => item.territorio_id === territorio)?.nome ?? `Microrregião ${cod}`);
  const panorama = usePanorama(territorio, ano);
  const panoramaPB = usePanorama("uf:25", ano);
  const serie = useSerie(territorio, "produtividade_t_ha");
  const nivelSuavizado = useSerie(territorio, "nivel_suavizado_t_ha");
  const oscilacao = useSerie(territorio, "oscilacao_t_ha");
  const seriePB = useSerie("uf:25", "produtividade_t_ha");
  const tendencias = useTendencias("microrregiao", "PB", janela);
  const tendenciaDaMicro = tendencias.data?.itens.find((item) => item.territorio_id === territorio);
  const leituraDaTendencia =
    tendenciaDaMicro === undefined ? undefined : lerTendencia(tendenciaDaMicro, janela);
  const municipios = useMunicipios(ano, "area_colhida_ha", "desc", cod);
  const insights = useInsights(territorio, ano, referencia);
  const dados = panorama.data;
  const produtividade = valorDoIndicador(dados, "produtividade_ponderada");
  const produtividadePB = valorDoIndicador(panoramaPB.data, "produtividade_ponderada");
  const diferencaPB =
    produtividade === null || produtividadePB === null ? null : produtividade - produtividadePB;
  const itens = useMemo(() => municipios.data?.itens ?? [], [municipios.data]);
  const cobertura = municipios.data?.cobertura;
  const produtores = cobertura?.presente ?? 0;
  const pesoNaAreaPB = itens.reduce((soma, item) => soma + (item.participacao_area_pb ?? 0), 0);
  const faixa = useMemo(
    () => faixaDeOscilacao(nivelSuavizado.data?.pontos, oscilacao.data?.pontos),
    [nivelSuavizado.data, oscilacao.data],
  );
  const pontos = useMemo(
    () => (serie.data?.pontos ?? []).map((ponto) => ({ ano: ponto.ano, valor: ponto.valor, situacao: ponto.situacao })),
    [serie.data],
  );
  const pontosPB = useMemo(
    () => (seriePB.data?.pontos ?? []).map((ponto) => ({ ano: ponto.ano, valor: ponto.valor })),
    [seriePB.data],
  );
  const linhaPB = useMemo(() => ({ rotulo: "Paraíba", pontos: pontosPB }), [pontosPB]);
  const destaque = useMemo(() => {
    const ponto = pontos.find((item) => item.ano === ano);
    if (ponto === undefined || ponto.valor === null) return undefined;
    return { ano, rotulo: `${ano}: ${formatarProdutividade(ponto.valor)}` };
  }, [pontos, ano]);
  const variacao = diferencaParaAnoAnterior(pontos, ano);
  const linhasInclinacao = useMemo(
    () => linhasDeInclinacao(serie.data?.tendencias, janela),
    [serie.data, janela],
  );
  const itensGrafico = useMemo<ItemRanking[]>(
    () =>
      itens.map((item) => {
        const semInformacao = item.situacao === "suprimido" || item.situacao === "sem_registro";
        const zero = item.situacao === "sem_producao";
        return {
          id: item.territorio_id,
          rotulo: nomeCurto(item.nome),
          valor: semInformacao ? null : (item.area_colhida_ha ?? 0),
          ausente: semInformacao,
          texto: semInformacao
            ? "sem informação"
            : zero
              ? "0 ha · sem produção"
              : `${formatarHectares(item.area_colhida_ha)} · ${formatarPercentual(item.participacao_area_pb)}`,
        };
      }),
    [itens],
  );
  const abrirMunicipio = useCallback(
    (id: string) => irPara("municipio", `/municipio/${id.replace("municipio:", "")}`),
    [irPara],
  );
  const consultasDaTela = [panorama, serie, seriePB, municipios, insights];
  const emFalha = consultasDaTela.find((consulta) => consulta.isError);
  const inexistente = panorama.error instanceof ErroApi && panorama.error.status === 404;
  const titulo =
    produtividade === null
      ? `${nome} em ${ano}: sem dado de produtividade`
      : `${nome} em ${ano}: produtividade de ${formatarProdutividade(produtividade)}${
          diferencaPB === null
            ? ""
            : diferencaPB === 0
              ? ", igual à da Paraíba"
              : `, ${formatarDiferencaProdutividade(Math.abs(diferencaPB)).replace(/^[+-]/, "")} ${diferencaPB > 0 ? "acima" : "abaixo"} da Paraíba`
        }`;
  return (
    <Pagina>
      <LinkRota destino="uf" sigla="PB" tamanho="pequeno">
        Voltar para a Paraíba
      </LinkRota>
      <CabecalhoPagina sobretitulo="Microrregião da Paraíba" titulo={titulo}>
        <p>
          A comparação com a Paraíba usa o mesmo ano. Os municípios abaixo mostram onde está a área
          de cana desta microrregião.
        </p>
      </CabecalhoPagina>
      {inexistente && (
        <EstadoAusente titulo={`Não encontramos a microrregião ${cod}`}>
          <p>Confira o código no endereço ou escolha a microrregião na tela da Paraíba.</p>
          <LinkRota destino="uf" sigla="PB">
            Ver a Paraíba
          </LinkRota>
        </EstadoAusente>
      )}
      {emFalha !== undefined && !inexistente && (
        <ErroCarga
          mensagem={emFalha.error instanceof ErroApi ? emFalha.error.message : undefined}
          aoTentarDeNovo={tentarDeNovo}
        />
      )}
      {panorama.isPending && <Carregando aoTentarDeNovo={tentarDeNovo} />}
      {dados !== undefined && (
        <Grade colunas="indicadores">
          <Kpi
            rotulo="Produtividade da microrregião"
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
            detalhe={{ rotulo: "Paraíba", valor: formatarProdutividade(produtividadePB) }}
          />
          <Kpi
            rotulo="Área colhida"
            valor={formatarHectares(dados.area_colhida_ha)}
            detalhe={{
              rotulo: "Produção",
              valor:
                dados.quantidade_produzida_t === null
                  ? formatarInteiro(null)
                  : `${formatarInteiro(dados.quantidade_produzida_t)} t`,
            }}
          />
          <Kpi
            rotulo="Peso na área da Paraíba"
            valor={municipios.isSuccess ? formatarPercentual(pesoNaAreaPB) : formatarPercentual(null)}
          />
          <Kpi
            rotulo="Municípios que produzem"
            valor={cobertura === undefined ? "dado ausente" : `${produtores} de ${itens.length}`}
            detalhe={
              cobertura === undefined
                ? undefined
                : { rotulo: "Zero registrado", valor: formatarInteiro(cobertura.sem_producao) }
            }
          />
        </Grade>
      )}
      <PainelInsights
        insights={insights.data}
        carregando={insights.isPending}
        aoTentarDeNovo={tentarDeNovo}
      />
      <Secao rotulo="Evidência">
        <Grade colunas="pares">
          <Card>
            {(serie.isPending || seriePB.isPending) && (
              <Carregando altura="grafico" aoTentarDeNovo={tentarDeNovo} />
            )}
            {serie.isSuccess && seriePB.isSuccess && (
              <GraficoSerieAnual
                titulo="A produtividade da microrregião acompanha a da Paraíba?"
                subtitulo="Produtividade (t/ha) por ano, ligada por linhas retas. Anos sem informação ficam hachurados, sem interpolar."
                alt={`Linha da produtividade de ${nome} e da Paraíba por ano, em t/ha${faixa === undefined ? "" : ", com a faixa de oscilação típica da microrregião"}. ${destaque?.rotulo ?? ""}`}
                unidade="t/ha"
                rotuloSerie={nome}
                pontos={pontos}
                referencia={linhaPB}
                destaque={destaque}
                faixa={faixa}
                formatarValor={formatarProdutividade}
                fonteTexto={FONTE_PAM}
              />
            )}
          </Card>
          <Card>
            {serie.isPending && <Carregando altura="grafico" aoTentarDeNovo={tentarDeNovo} />}
            {serie.isSuccess && (
              <GraficoInclinacao
                titulo={`A tendência dos últimos ${janela} anos é de alta, ou a margem de incerteza inclui zero?`}
                subtitulo="Inclinação em t/ha por ano, com a margem de incerteza. Estável quer dizer que a margem inclui zero."
                alt={`Inclinação da produtividade de ${nome} na janela de ${janela} anos: ${linhasInclinacao.map((linha) => `${linha.rotulo}, ${PALAVRA_CLASSE[linha.classe]}`).join("; ")}.`}
                unidade="t/ha por ano"
                linhas={linhasInclinacao}
                fonteTexto={`${FONTE_PAM} Janela escolhida na barra de filtros.`}
              />
            )}
          </Card>
        </Grade>
        {leituraDaTendencia !== undefined && (
          <Card>
            <InterpretacaoModelo
              diz={[`${nome}, últimos ${janela} anos. ${leituraDaTendencia.frase}`]}
              avisos={leituraDaTendencia.avisos}
              naoDiz={[
                "Não diz que a produtividade vai continuar nesse ritmo. O CanaVis não faz previsão.",
                "Não explica o motivo da subida ou da queda, como clima, variedade ou manejo.",
                "Estável não é o mesmo que sem mudança: é falta de evidência para afirmar mudança.",
              ]}
            />
          </Card>
        )}
        <Card>
          {municipios.isPending && (
            <Carregando altura="grafico" aoTentarDeNovo={tentarDeNovo} />
          )}
          {municipios.isSuccess && produtores < MINIMO_PRODUTORES && (
            <>
              <Texto role="status">
                Base pequena: só {produtores} {produtores === 1 ? "município produz" : "municípios produzem"} cana
                nesta microrregião em {ano}. Com menos de {MINIMO_PRODUTORES} produtores não montamos
                um ranking; veja a tabela abaixo.
              </Texto>
            </>
          )}
          {municipios.isSuccess && produtores >= MINIMO_PRODUTORES && (
            <>
              <GraficoRanking
                titulo="Quais municípios concentram a área de cana desta microrregião?"
                subtitulo={`Área colhida em ${ano} (ha) e participação na área da Paraíba. Zero registrado aparece como 0; dado não divulgado aparece hachurado.`}
                alt={`Barras horizontais de área colhida dos ${itens.length} municípios da microrregião em ${ano}, da maior para a menor.`}
                unidade="área colhida (ha) e participação"
                colunaRotulo="Município"
                itens={itensGrafico}
                cor="marca"
                aoSelecionar={abrirMunicipio}
                clicavel="Clique em uma barra para abrir o município."
                fonteTexto={FONTE_PAM}
              />
              <Legenda titulo="Como ler a ausência">
                <ItemLegenda padrao="ausente">Sem informação (dado não divulgado): nunca é zero</ItemLegenda>
              </Legenda>
            </>
          )}
        </Card>
      </Secao>
      <Secao rotulo="Detalhe">
        <Card>
          {municipios.isSuccess && (
            <TabelaMunicipios
              itens={itens}
              legenda={`Municípios da microrregião de ${nome} em ${ano}`}
              comProdutividade
              renderNome={(item) => (
                <LinkRota destino="municipio" cod={item.territorio_id.replace("municipio:", "")}>
                  {nomeCurto(item.nome)}
                </LinkRota>
              )}
            />
          )}
          <Texto tom="secundario" tamanho="pequeno">
            Valores municipais de produtividade tendem a se repetir; use a área para comparar
            municípios.
          </Texto>
          <LinkRota destino="municipios" variante="contorno">
            Ver todos os municípios da Paraíba
          </LinkRota>
        </Card>
      </Secao>
      <DefinicoesDaTela rota="microrregiao" />
      <EstadoDaVisao rota="microrregiao" busca={busca} />
    </Pagina>
  );
}
