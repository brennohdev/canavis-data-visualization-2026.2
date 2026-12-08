import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { DefinicoesDaTela } from "@/components/dados/definicoes-da-tela";
import { EstadoDaVisao } from "@/components/dados/estado-da-visao";
import { useTentarDeNovo } from "@/lib/consultas";
import { Carregando, ErroCarga } from "@/components/dados/estado-consulta";
import { Kpi } from "@/components/dados/kpi";
import { PainelLeitura } from "@/components/dados/painel-leitura";
import { ListaFontes } from "@/components/dados/selo-fonte";
import { CabecalhoPagina } from "@/components/ui/cabecalho-pagina";
import { Card } from "@/components/ui/card";
import { Grade } from "@/components/ui/grade";
import { VerMais } from "@/components/ui/ver-mais";
import { GraficoBarras } from "@/components/ui/grafico-barras";
import { GraficoSerie, type SerieGrafico } from "@/components/ui/grafico-serie";
import { Pagina } from "@/components/ui/pagina";
import { Texto } from "@/components/ui/texto";
import { Titulo } from "@/components/ui/titulo";
import { ausente } from "@/lib/formato";
import { ErroApi } from "@/lib/api";
import {
  buscarAcucar,
  buscarCambio,
  buscarCot,
  buscarPaises,
  type FonteMercado,
  type MercadoResposta,
  type PontoMercado,
} from "@/lib/api-mercado";
import type { Periodo } from "@/lib/busca";
import {
  ATRIBUTOS_PADRAO,
  PAISES_PADRAO,
  agregacaoDoPeriodo,
  barrasPorPais,
  desdeDoPeriodo,
  fonteDe,
  fonteDisponivel,
  formatarCentavosPorLibra,
  formatarData,
  formatarReais,
  formatarReaisPorTonelada,
  formatarVariacao,
  iceEmReais,
  posicaoLiquida,
  reaisPorTonelada,
  serieDe,
  textoDeLeitura,
  tituloDoRecorte,
  ultimoPonto,
  variacaoDaSerie,
} from "@/lib/mercado";
import { useBuscaAtual } from "@/lib/navegacao";
import { TEXTO_PERIODO } from "@/lib/rotulos";
const FORMATO_INTEIRO = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });
function formatarMilToneladas(valor: number) {
  return FORMATO_INTEIRO.format(valor);
}
function mensagemDe(erro: unknown) {
  return erro instanceof ErroApi ? erro.message : undefined;
}
function fontesDaResposta(resposta: MercadoResposta | undefined): FonteMercado[] {
  if (resposta === undefined) return [];
  const comSerie = new Set(resposta.series.map((serie) => serie.fonte_id));
  return resposta.fontes.filter((fonte) => comSerie.has(fonte.fonte_id));
}
function pontosDe(resposta: MercadoResposta | undefined, id: string): PontoMercado[] {
  return serieDe(resposta, id)?.pontos ?? [];
}
function SecaoSemDados({ fonte }: { fonte: FonteMercado | undefined }) {
  return (
    <Texto role="status" tom="erro">
      {fonte === undefined
        ? "Sem dados desta seção agora."
        : `Sem dados de ${fonte.nome} agora. As outras seções seguem normalmente.`}
    </Texto>
  );
}
export function TelaMercado() {
  const busca = useBuscaAtual();
  const tentarDeNovo = useTentarDeNovo();
  const periodo: Periodo = busca.periodo ?? "12m";
  const [hoje] = useState(() => new Date());
  const desde = desdeDoPeriodo(periodo, hoje);
  const agregacao = agregacaoDoPeriodo(periodo);
  const cambio = useQuery({
    queryKey: ["mercado", "cambio", desde, agregacao],
    queryFn: () => buscarCambio(desde, agregacao),
    retry: false,
  });
  const acucar = useQuery({
    queryKey: ["mercado", "acucar", desde, agregacao],
    queryFn: () => buscarAcucar(desde, agregacao),
    retry: false,
  });
  const paises = useQuery({
    queryKey: ["mercado", "paises"],
    queryFn: () => buscarPaises(),
    retry: false,
  });
  const cot = useQuery({
    queryKey: ["mercado", "cot", desde],
    queryFn: () => buscarCot(desde),
    retry: false,
  });
  const ptax = pontosDe(cambio.data, "cambio_usd_brl");
  const fonteCambio = fonteDe(cambio.data, "bcb_sgs");
  const yahoo = pontosDe(acucar.data, "acucar_ny11_fechamento");
  const fred = pontosDe(acucar.data, "acucar_isa_fred");
  const usaYahoo = fonteDisponivel(fonteDe(acucar.data, "yahoo")) && yahoo.length > 0;
  const iceSerie = usaYahoo ? yahoo : fonteDisponivel(fonteDe(acucar.data, "fred")) ? fred : [];
  const fonteIce = fonteDe(acucar.data, usaYahoo ? "yahoo" : "fred");
  const reais = fonteDisponivel(fonteCambio) ? iceEmReais(iceSerie, ptax) : [];
  const ultimoPtax = ultimoPonto(fonteDisponivel(fonteCambio) ? ptax : []);
  const ultimoIce = ultimoPonto(iceSerie);
  const textoLeitura = textoDeLeitura({
    cambio: ultimoPtax,
    ice: ultimoIce,
    reais,
    fonteCambio,
    fonteIce,
  });
  const nomeIce = usaYahoo
    ? "ICE açúcar nº 11 (Yahoo Finance, fonte não oficial)"
    : "Preço mundial do açúcar (FMI via FRED, mensal)";
  const cenarioIce = busca.ice ?? ultimoIce?.valor;
  const cenarioCambio = busca.cambio ?? ultimoPtax?.valor;
  const emCenario = busca.ice !== undefined || busca.cambio !== undefined;
  const seriesCambio: SerieGrafico[] = [
    { id: "ptax", rotulo: "PTAX", cor: "marca", traco: "continuo", pontos: ptax },
  ];
  const seriesIce: SerieGrafico[] =
    reais.length > 0
      ? [{ id: "ice_reais", rotulo: "R$/t", cor: "acucar", traco: "continuo", pontos: reais }]
      : [];
  const seriesIceDolar: SerieGrafico[] = [
    { id: "ice", rotulo: "US¢/lb", cor: "acucar", traco: "continuo", pontos: iceSerie },
  ];
  const liquidoFundos = posicaoLiquida(
    pontosDe(cot.data, "cot_acucar_managed_money_long"),
    pontosDe(cot.data, "cot_acucar_managed_money_short"),
  );
  const liquidoProdutores = posicaoLiquida(
    pontosDe(cot.data, "cot_acucar_produtores_long"),
    pontosDe(cot.data, "cot_acucar_produtores_short"),
  );
  const seriesCot: SerieGrafico[] = [
    { id: "fundos", rotulo: "Fundos", cor: "marca", traco: "continuo", pontos: liquidoFundos },
    {
      id: "produtores",
      rotulo: "Produtores",
      cor: "etanol",
      traco: "tracejado",
      pontos: liquidoProdutores,
    },
  ];
  const barras = barrasPorPais(paises.data, PAISES_PADRAO, ATRIBUTOS_PADRAO);
  const todasAsFontes = [
    ...fontesDaResposta(cambio.data),
    ...fontesDaResposta(acucar.data),
    ...fontesDaResposta(paises.data),
    ...fontesDaResposta(cot.data),
  ];
  const fontesUnicas = todasAsFontes.filter(
    (fonte, indice) => todasAsFontes.findIndex((outra) => outra.fonte_id === fonte.fonte_id) === indice,
  );
  const consultasDaTela = [cambio, acucar, paises, cot];
  const consultasEmFalha = consultasDaTela.filter((consulta) => consulta.isError);
  const fontesCambio = fonteCambio === undefined ? [] : [fonteCambio];
  const fontesIce = fonteIce === undefined ? [] : [fonteIce];
  const fontesCot = fontesDaResposta(cot.data);
  const fontesPaises = fontesDaResposta(paises.data);
  const ultimoFundos = ultimoPonto(liquidoFundos);
  const ultimoProdutores = ultimoPonto(liquidoProdutores);
  const ultimoReais = ultimoPonto(reais);
  const contextoPeriodo = ` em ${TEXTO_PERIODO[periodo]}`;
  function variacaoDe(pontos: readonly PontoMercado[]) {
    const valor = variacaoDaSerie(pontos);
    return valor === undefined
      ? undefined
      : { valor, texto: formatarVariacao(valor), contexto: contextoPeriodo };
  }
  return (
    <Pagina>
      <CabecalhoPagina
        sobretitulo="Mercado internacional"
        titulo={tituloDoRecorte(reais, periodo)}
      >
        <Texto>
          Recorte de {TEXTO_PERIODO[periodo]}, desde {formatarData(desde)}. Câmbio PTAX, açúcar nº 11
          da ICE e os países que disputam o mercado: Brasil, Índia, Tailândia e China.
        </Texto>
        <Texto>Os dados internacionais não alteram as telas de produção da PAM.</Texto>
      </CabecalhoPagina>
      {emCenario && cenarioIce !== undefined && cenarioCambio !== undefined && (
        <Kpi
          rotulo="Açúcar em reais no cenário"
          valor={formatarReaisPorTonelada(reaisPorTonelada(cenarioIce, cenarioCambio))}
          detalhe={{
            rotulo: "ICE e câmbio usados",
            valor: `${formatarCentavosPorLibra(cenarioIce)} e ${formatarReais(cenarioCambio)}`,
          }}
        />
      )}
      {consultasEmFalha.length > 0 && (
        <ErroCarga
          mensagem={
            mensagemDe(consultasEmFalha[0]?.error) ??
            "Parte dos dados de mercado não carregou. As demais seções seguem normalmente."
          }
          aoTentarDeNovo={tentarDeNovo}
        />
      )}
      <Grade colunas="indicadores">
        <Kpi
          rotulo="Dólar PTAX mais recente"
          valor={ultimoPtax === undefined ? ausente : formatarReais(ultimoPtax.valor)}
          unidade="por dólar"
          variacao={variacaoDe(fonteDisponivel(fonteCambio) ? ptax : [])}
          detalhe={
            ultimoPtax === undefined
              ? undefined
              : { rotulo: "Cotação de", valor: formatarData(ultimoPtax.data) }
          }
        />
        <Kpi
          rotulo="Açúcar em reais"
          valor={
            ultimoReais === undefined ? ausente : formatarReaisPorTonelada(ultimoReais.valor)
          }
          variacao={variacaoDe(reais)}
          detalhe={
            ultimoReais === undefined
              ? undefined
              : { rotulo: "Conversão de", valor: formatarData(ultimoReais.data) }
          }
        />
        <Kpi
          rotulo="Açúcar nº 11 na ICE"
          valor={
            ultimoIce === undefined
              ? ausente
              : formatarCentavosPorLibra(ultimoIce.valor).replace(/\s*US¢\/lb$/, "")
          }
          unidade={ultimoIce === undefined ? undefined : "US¢/lb"}
          variacao={variacaoDe(iceSerie)}
          detalhe={
            ultimoIce === undefined
              ? undefined
              : { rotulo: "Fechamento de", valor: formatarData(ultimoIce.data) }
          }
        />
        <Kpi
          rotulo="Fundos: posição líquida"
          valor={ultimoFundos === undefined ? ausente : formatarMilToneladas(ultimoFundos.valor)}
          unidade="contratos"
          detalhe={
            ultimoProdutores === undefined
              ? undefined
              : { rotulo: "Produtores", valor: formatarMilToneladas(ultimoProdutores.valor) }
          }
        />
      </Grade>
      {textoLeitura !== "" && <PainelLeitura>{textoLeitura}</PainelLeitura>}
      <Grade>
        <Card>
          {cambio.isPending && <Carregando altura="grafico" aoTentarDeNovo={tentarDeNovo} />}
          {cambio.isSuccess && ptax.length === 0 && <SecaoSemDados fonte={fonteCambio} />}
          {cambio.isSuccess && ptax.length > 0 && (
            <GraficoSerie
              titulo="Câmbio: dólar PTAX (venda)"
              alt={`Linha do dólar PTAX de ${formatarData(ptax[0]?.data ?? desde)} a ${formatarData(ultimoPtax?.data ?? desde)}, último valor ${formatarReais(ultimoPtax?.valor ?? 0)}.`}
              unidade="R$/US$"
              series={seriesCambio}
              formatarValor={formatarReais}
              formatarData={formatarData}
              fontes={fontesCambio}
            />
          )}
        </Card>
        <Card>
          {acucar.isPending && <Carregando altura="grafico" aoTentarDeNovo={tentarDeNovo} />}
          {acucar.isSuccess && iceSerie.length === 0 && (
            <SecaoSemDados fonte={fonteDe(acucar.data, "yahoo")} />
          )}
          {acucar.isSuccess && iceSerie.length > 0 && reais.length > 0 && (
            <GraficoSerie
              titulo={`${nomeIce} em reais por tonelada`}
              alt={`Linha do açúcar em reais por tonelada de ${formatarData(reais[0]?.data ?? desde)} a ${formatarData(ultimoPonto(reais)?.data ?? desde)}, último valor ${formatarReaisPorTonelada(ultimoPonto(reais)?.valor ?? 0)}.`}
              unidade="R$/t"
              series={seriesIce}
              formatarValor={formatarReaisPorTonelada}
              formatarData={formatarData}
              fontes={[...fontesIce, ...fontesCambio]}
            />
          )}
          {acucar.isSuccess && iceSerie.length > 0 && reais.length === 0 && (
            <>
              <Texto role="status" tom="erro">
                Sem o câmbio PTAX agora, o açúcar aparece em US¢/lb e não em reais.
              </Texto>
              <GraficoSerie
                titulo={nomeIce}
                alt={`Linha do açúcar em US¢/lb, último valor ${formatarCentavosPorLibra(ultimoIce?.valor ?? 0)}.`}
                unidade="US¢/lb"
                series={seriesIceDolar}
                formatarValor={formatarCentavosPorLibra}
                formatarData={formatarData}
                fontes={fontesIce}
              />
            </>
          )}
          {acucar.isSuccess && !usaYahoo && iceSerie.length > 0 && (
            <Texto role="status" tom="erro" tamanho="pequeno">
              O Yahoo Finance está fora do ar. A série mostrada é a mensal do FMI via FRED.
            </Texto>
          )}
        </Card>
        <Card>
          {cot.isPending && <Carregando altura="grafico" aoTentarDeNovo={tentarDeNovo} />}
          {cot.isSuccess && liquidoFundos.length === 0 && liquidoProdutores.length === 0 && (
            <SecaoSemDados fonte={fonteDe(cot.data, "cftc")} />
          )}
          {cot.isSuccess && (liquidoFundos.length > 0 || liquidoProdutores.length > 0) && (
            <GraficoSerie
              titulo="Posicionamento COT: posição líquida (compra menos venda)"
              alt={`Linhas semanais da posição líquida de fundos e produtores no açúcar nº 11, em contratos. Último dado de fundos: ${formatarMilToneladas(ultimoPonto(liquidoFundos)?.valor ?? 0)}.`}
              unidade="contratos"
              series={seriesCot}
              formatarValor={formatarMilToneladas}
              formatarData={formatarData}
              fontes={fontesCot}
            />
          )}
        </Card>
        <Card>
          <Titulo nivel={2}>Status das fontes</Titulo>
          {fontesUnicas.length === 0 && (
            <Texto tom="secundario">Sem informação de fontes agora.</Texto>
          )}
          {fontesUnicas.length > 0 && (
            <ListaFontes titulo="Fontes de mercado" fontes={fontesUnicas} />
          )}
        </Card>
      </Grade>
      <VerMais
        titulo="Produção e exportação por país"
        descricao="Brasil, Índia, Tailândia e China, em dado anual do USDA."
      >
        {paises.isPending && <Carregando altura="grafico" aoTentarDeNovo={tentarDeNovo} />}
        {paises.isSuccess && barras.every((item) => item.barras.length === 0) && (
          <SecaoSemDados fonte={fonteDe(paises.data, "usda_psd")} />
        )}
        {paises.isSuccess && (
          <Grade>
            {barras
              .filter((item) => item.barras.length > 0)
              .map((item) => (
                <GraficoBarras
                  key={item.atributo}
                  titulo={`${item.rotulo} de açúcar por país, ano comercial ${item.ano}`}
                  alt={`Barras de ${item.rotulo.toLowerCase()} de açúcar por país em mil toneladas: ${item.barras.map((barra) => `${barra.rotulo} ${formatarMilToneladas(barra.valor)}`).join("; ")}.`}
                  unidade="mil t"
                  barras={item.barras}
                  formatarValor={formatarMilToneladas}
                  fontes={fontesPaises}
                />
              ))}
          </Grade>
        )}
        {paises.isSuccess && (
          <Texto tom="secundario" tamanho="pequeno">
            Dado anual do USDA: o período acima não se aplica. Países: Brasil, Índia, Tailândia e
            China.
          </Texto>
        )}
      </VerMais>
      <DefinicoesDaTela rota="mercado" />
      <EstadoDaVisao rota="mercado" busca={busca} />
    </Pagina>
  );
}
