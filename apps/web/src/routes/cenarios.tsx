import { FONTE_PAM } from "@/lib/fontes";
import { useMemo } from "react";
import { CartaoCenario } from "@/components/dados/cartao-cenario";
import { Carregando, ErroCarga } from "@/components/dados/estado-consulta";
import { DefinicoesDaTela } from "@/components/dados/definicoes-da-tela";
import { EstadoDaVisao } from "@/components/dados/estado-da-visao";
import { Kpi } from "@/components/dados/kpi";
import { LinkRota } from "@/components/dados/link-rota";
import { PainelLeitura } from "@/components/dados/painel-leitura";
import { CabecalhoPagina } from "@/components/ui/cabecalho-pagina";
import { Card } from "@/components/ui/card";
import { Fila } from "@/components/ui/fila";
import { Grade } from "@/components/ui/grade";
import { GraficoRanking, type ItemRanking } from "@/components/ui/grafico-ranking";
import { GraficoSerieAnual, type MetaGrafico } from "@/components/ui/grafico-serie-anual";
import { Pagina } from "@/components/ui/pagina";
import { Secao } from "@/components/ui/secao";
import { Texto } from "@/components/ui/texto";
import { ErroApi, type CenarioPreco } from "@/lib/api";
import { ANO_PADRAO } from "@/lib/busca";
import {
  ETIQUETA,
  focoDeMeta,
  focoDePreco,
  referenciaDeMeta,
  rotuloCurtoDaMeta,
  textoDeAnos,
  textoDeConversao,
  textoDeDistancia,
  textoDeVariacaoBase,
  tituloDeCenarios,
  valorEmReais,
  variacaoDoPreco,
} from "@/lib/cenarios";
import { useTentarDeNovo, useSimulacao } from "@/lib/consultas";
import {
  formatarDiferencaProdutividade,
  formatarInteiro,
  formatarProdutividade,
} from "@/lib/formato";
import { formatarData } from "@/lib/mercado";
import { useBuscaAtual } from "@/lib/navegacao";
function rotuloDoPreco(item: CenarioPreco): string {
  return item.id === "ativo" ? "Seu cenário" : item.id === "base" ? "Base" : item.rotulo;
}
export function TelaCenarios() {
  const busca = useBuscaAtual();
  const tentarDeNovo = useTentarDeNovo();
  const uf = busca.uf ?? "PB";
  const ano = busca.ano ?? ANO_PADRAO;
  const referencia = referenciaDeMeta(busca.ref ?? "grupo");
  const consulta = useSimulacao({
    uf,
    ano,
    ref: referencia.ref,
    meta: busca.meta,
    cambio: busca.cambio,
    ice: busca.ice,
  });
  const dados = consulta.data;
  const focoMeta = dados === undefined ? undefined : focoDeMeta(dados);
  const focoPreco = dados === undefined ? undefined : focoDePreco(dados);
  const metasDoGrafico = useMemo<MetaGrafico[]>(
    () =>
      (dados?.metas ?? []).map((item) => ({
        id: item.id,
        rotulo: rotuloCurtoDaMeta(item),
        valor: item.meta_t_ha,
        ativa: item.id === "ativo",
      })),
    [dados],
  );
  const pontos = useMemo(
    () => (dados?.serie ?? []).map((ponto) => ({ ano: ponto.ano, valor: ponto.valor })),
    [dados],
  );
  const itensDePreco = useMemo<ItemRanking[]>(
    () =>
      (dados?.precos ?? []).map((item) => ({
        id: item.id,
        rotulo: rotuloDoPreco(item),
        valor: item.reais_por_t,
        texto: valorEmReais(item),
        destaque: item.id === "ativo",
      })),
    [dados],
  );
  const basePreco = dados?.precos[0];
  const fontePreco =
    dados?.data_preco == null
      ? undefined
      : `Fonte: açúcar nº 11 da bolsa ICE (via Yahoo Finance, fonte não oficial) e dólar PTAX de venda (Banco Central do Brasil), dado de ${formatarData(dados.data_preco)}. Conversão: preço da ICE × 22,0462 × dólar. Cálculos do CanaVis.`;
  const mensagemDeErro = consulta.error instanceof ErroApi ? consulta.error.message : undefined;
  return (
    <Pagina>
      <LinkRota destino="panorama" tamanho="pequeno">
        Início
      </LinkRota>
      <CabecalhoPagina
        sobretitulo="Cenários"
        titulo={dados === undefined ? `Cenários de ${uf} em ${ano}` : tituloDeCenarios(dados)}
      >
        <Texto>
          Hipóteses de leitura, não previsões. Compare metas de produtividade e o açúcar em reais lado
          a lado e abra o link para reencontrar o mesmo cenário.
        </Texto>
        {referencia.ajustada && (
          <Texto>A referência de participação não define meta. Usamos a média das UFs de porte parecido.</Texto>
        )}
      </CabecalhoPagina>
      {consulta.isError && (
        <ErroCarga mensagem={mensagemDeErro} aoTentarDeNovo={tentarDeNovo} />
      )}
      {consulta.isPending && <Carregando aoTentarDeNovo={tentarDeNovo} />}
      {dados !== undefined && focoMeta !== undefined && (
        <>
          <Grade colunas="indicadores">
            <Kpi
              rotulo={`Produtividade (${dados.territorio})`}
              valor={formatarProdutividade(dados.produtividade_t_ha)}
              detalhe={{ rotulo: "UFs de porte parecido", valor: dados.grupo }}
            />
            <Kpi
              rotulo="Distância para a meta"
              valor={formatarDiferencaProdutividade(focoMeta.distancia_t_ha)}
              detalhe={{ rotulo: "Meta", valor: formatarProdutividade(focoMeta.meta_t_ha) }}
              marcado={focoMeta.id === "ativo" ? "Cenário ativo" : undefined}
            />
            <Kpi
              rotulo="Anos com a meta atingida"
              valor={`${focoMeta.anos_atingidos} de ${focoMeta.anos_total}`}
              detalhe={{ rotulo: "Janela", valor: `${dados.inicio_janela} a ${dados.fim_janela}` }}
            />
            <Kpi
              rotulo="Açúcar em reais"
              valor={focoPreco === undefined ? "dado ausente" : valorEmReais(focoPreco)}
              variacao={focoPreco === undefined ? undefined : variacaoDoPreco(focoPreco)}
              detalhe={
                focoPreco === undefined
                  ? { rotulo: "Mercado", valor: "ICE e PTAX indisponíveis" }
                  : { rotulo: "Conversão", valor: textoDeConversao(focoPreco) }
              }
              marcado={focoPreco?.id === "ativo" ? "Cenário ativo" : undefined}
            />
          </Grade>
          <PainelLeitura variante="completo" itens={dados.leitura} />
          <Secao rotulo="Comparação: metas de produtividade">
            <Grade colunas="cenarios">
              {dados.metas.map((item) => (
                <CartaoCenario
                  key={item.id}
                  etiqueta={ETIQUETA[item.id]}
                  rotulo={item.rotulo}
                  valor={formatarProdutividade(item.meta_t_ha)}
                  ativo={item.id === "ativo"}
                  detalhes={[
                    { rotulo: "Distância", valor: textoDeDistancia(item) },
                    { rotulo: "Meta atingida em", valor: textoDeAnos(item) },
                  ]}
                  leitura={item.leitura}
                />
              ))}
            </Grade>
          </Secao>
          <Secao rotulo="Comparação: açúcar em reais">
            {dados.precos.length === 0 ? (
              <Card espaco="compacto">
                <Texto>
                  Câmbio e ICE não estão disponíveis agora, então não há conversão para reais.
                </Texto>
                <LinkRota destino="mercado" variante="contorno">
                  Ver o estado das fontes de mercado
                </LinkRota>
              </Card>
            ) : (
              <>
                <Texto tom="secundario">
                  Conversão aritmética de ICE e câmbio, não é previsão. Os valores da base são os do
                  último dia com os dois dados.
                </Texto>
                <Grade colunas="cenarios">
                  {dados.precos.map((item) => (
                    <CartaoCenario
                      key={item.id}
                      etiqueta={ETIQUETA[item.id]}
                      rotulo={item.rotulo}
                      valor={valorEmReais(item)}
                      ativo={item.id === "ativo"}
                      detalhes={[
                        { rotulo: "Conversão", valor: textoDeConversao(item) },
                        {
                          rotulo: item.id === "base" ? "Variação" : "Frente à base",
                          valor: textoDeVariacaoBase(item),
                        },
                      ]}
                      leitura={item.leitura}
                    />
                  ))}
                </Grade>
              </>
            )}
          </Secao>
          <Secao rotulo="Evidência">
            <Grade colunas="pares">
              <Card>
                <GraficoSerieAnual
                  titulo={`A produtividade de ${dados.territorio} chegou a cada meta nos últimos ${dados.serie.length} anos?`}
                  subtitulo="Produtividade (t/ha) por ano, ligada por linhas retas, sem suavização. As linhas horizontais marcam cada meta."
                  alt={`Linha da produtividade de ${dados.territorio} de ${dados.inicio_janela} a ${dados.fim_janela}, com uma linha horizontal por meta: ${dados.metas.map((item) => `${rotuloCurtoDaMeta(item)}, ${formatarProdutividade(item.meta_t_ha)}`).join("; ")}.`}
                  unidade="t/ha"
                  rotuloSerie={dados.territorio}
                  pontos={pontos}
                  metas={metasDoGrafico}
                  destaque={{
                    ano: dados.ano,
                    rotulo: `${dados.ano}: ${formatarProdutividade(dados.produtividade_t_ha)}`,
                  }}
                  formatarValor={formatarProdutividade}
                  fonteTexto={FONTE_PAM}
                />
              </Card>
              <Card>
                {dados.precos.length === 0 || basePreco === undefined ? (
                  <Texto tom="secundario">Sem câmbio e ICE, o gráfico do açúcar em reais não é exibido.</Texto>
                ) : (
                  <GraficoRanking
                    titulo="Quanto vale a tonelada de açúcar em reais em cada hipótese?"
                    subtitulo="R$ por tonelada = preço da ICE (US¢/lb) × 22,0462 × dólar PTAX. Conversão aritmética, não é previsão. A linha tracejada marca a base."
                    alt={`Barras horizontais do açúcar em reais por tonelada: ${dados.precos.map((item) => `${rotuloDoPreco(item)}, ${valorEmReais(item)}`).join("; ")}.`}
                    unidade="R$/t"
                    colunaRotulo="Cenário"
                    itens={itensDePreco}
                    cor="neutra"
                    referencia={{
                      valor: basePreco.reais_por_t,
                      rotulo: `Base ${valorEmReais(basePreco)}`,
                    }}
                    formatarTick={formatarInteiro}
                    fonteTexto={fontePreco}
                  />
                )}
              </Card>
            </Grade>
          </Secao>
          <Secao rotulo="Detalhe">
            <Card espaco="compacto">
              <Texto tom="secundario">
                Veja a série de câmbio e ICE, os casos para levar à reunião ou volte à UF.
              </Texto>
              <Fila>
                <LinkRota destino="mercado" variante="contorno">
                  Ver câmbio e ICE
                </LinkRota>
                <LinkRota destino="prioridades" variante="contorno">
                  Ver os casos prioritários
                </LinkRota>
                <LinkRota destino="uf" sigla={dados.uf} variante="contorno">
                  Voltar à UF
                </LinkRota>
              </Fila>
            </Card>
          </Secao>
        </>
      )}
      <DefinicoesDaTela rota="cenarios" />
      <EstadoDaVisao rota="cenarios" busca={busca} />
    </Pagina>
  );
}
