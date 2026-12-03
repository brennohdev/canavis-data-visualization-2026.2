import { rotuloDoGrupo } from "@/lib/rotulos";
import { FONTE_PAM } from "@/lib/fontes";
import { useCallback, useMemo } from "react";
import { Carregando, ErroCarga, EstadoAusente } from "@/components/dados/estado-consulta";
import { DefinicoesDaTela } from "@/components/dados/definicoes-da-tela";
import { EstadoDaVisao } from "@/components/dados/estado-da-visao";
import { Kpi } from "@/components/dados/kpi";
import { LinkRota } from "@/components/dados/link-rota";
import { PainelInsights } from "@/components/dados/painel-insights";
import { CabecalhoPagina } from "@/components/ui/cabecalho-pagina";
import { Card } from "@/components/ui/card";
import { Fila, ListaFila } from "@/components/ui/fila";
import { Grade } from "@/components/ui/grade";
import { GraficoInclinacao, PALAVRA_CLASSE } from "@/components/ui/grafico-inclinacao";
import { GraficoRanking, type ItemRanking } from "@/components/ui/grafico-ranking";
import { GraficoSerieAnual } from "@/components/ui/grafico-serie-anual";
import { Pagina } from "@/components/ui/pagina";
import { Secao } from "@/components/ui/secao";
import { Texto } from "@/components/ui/texto";
import { ErroApi } from "@/lib/api";
import type { Janela, Ref } from "@/lib/busca";
import {
  useTentarDeNovo,
  useInsights,
  usePanorama,
  useRanking,
  useSerie,
  useTerritorios,
} from "@/lib/consultas";
import {
  formatarDiferencaProdutividade,
  formatarInteiro,
  formatarPercentual,
  formatarPercentualSinal,
  formatarProdutividade,
} from "@/lib/formato";
import { linhasDeInclinacao } from "@/lib/inclinacao";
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
  const ranking = useRanking("uf", "produtividade_ponderada", ano);
  const insights = useInsights(territorio, ano, referencia);
  const microAtual = useRanking("microrregiao", "produtividade_ponderada", ano, "PB");
  const anoBase = Math.max(ANO_MIN_SERIE, ano - (janela - 1));
  const microBase = useRanking("microrregiao", "produtividade_ponderada", anoBase, "PB");
  const territoriosMicro = useTerritorios("microrregiao", "PB");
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
  const ufInexistente = territorios.isSuccess && alvo === undefined;
  const consultasDaTela = [territorios, panorama, serie, insights, ...(ehPB ? [microAtual, microBase] : [])];
  const emFalha = ufInexistente ? undefined : consultasDaTela.find((consulta) => consulta.isError);
  const sufixoInclinacao = `${janela} anos`;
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
                  alt={`Linha da produtividade de ${nome} de ${pontos[0]?.ano ?? ""} a ${pontos[pontos.length - 1]?.ano ?? ""}, com a média de cada fase e ${ano} em destaque${pontoAno === null ? "" : `, ${formatarProdutividade(pontoAno)}`}.`}
                  unidade="t/ha"
                  rotuloSerie={nome}
                  pontos={pontos}
                  fases={fases}
                  marco={marco}
                  destaque={destaque}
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
          <Card>
            {serie.isPending && <Carregando altura="grafico" aoTentarDeNovo={tentarDeNovo} />}
            {serie.isSuccess && (
              <GraficoInclinacao
                titulo={`A tendência dos últimos ${sufixoInclinacao} é de alta, ou o intervalo inclui zero?`}
                subtitulo="Inclinação em t/ha por ano, com intervalo de confiança de 95%. Estável quer dizer que o intervalo inclui zero: não há base para afirmar alta ou queda."
                alt={`Inclinação da produtividade de ${nome} na janela de ${sufixoInclinacao}: ${linhasInclinacao.map((linha) => `${linha.rotulo}, ${PALAVRA_CLASSE[linha.classe]}`).join("; ")}.`}
                unidade="t/ha por ano"
                linhas={linhasInclinacao}
                fonteTexto={`${FONTE_PAM} Janela escolhida na barra de filtros.`}
              />
            )}
          </Card>
        </Grade>
        {ehPB && (
          <Grade colunas="pares">
            <Card>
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
            </Card>
            <Card>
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
            </Card>
          </Grade>
        )}
      </Secao>
      <Secao rotulo="Detalhe">
        {ehPB ? (
          <Card espaco="compacto">
            <Texto tom="secundario">Abra uma microrregião ou veja onde está a base de cana entre os municípios.</Texto>
            <ListaFila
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
