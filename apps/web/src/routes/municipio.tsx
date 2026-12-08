import { FONTE_PAM } from "@/lib/fontes";
import { useMemo } from "react";
import { Carregando, ErroCarga, EstadoAusente } from "@/components/dados/estado-consulta";
import { DefinicoesDaTela } from "@/components/dados/definicoes-da-tela";
import { EstadoDaVisao } from "@/components/dados/estado-da-visao";
import { Kpi } from "@/components/dados/kpi";
import { LinkRota } from "@/components/dados/link-rota";
import { PainelInsights } from "@/components/dados/painel-insights";
import { CabecalhoPagina } from "@/components/ui/cabecalho-pagina";
import { Card } from "@/components/ui/card";
import { Grade } from "@/components/ui/grade";
import { GraficoSerieAnual } from "@/components/ui/grafico-serie-anual";
import { Pagina } from "@/components/ui/pagina";
import { Secao } from "@/components/ui/secao";
import { Texto } from "@/components/ui/texto";
import { ErroApi } from "@/lib/api";
import type { Ref } from "@/lib/busca";
import {
  useTentarDeNovo,
  useInsights,
  useMunicipios,
  usePanorama,
  useSerie,
  useTerritorios,
} from "@/lib/consultas";
import {
  formatarHectares,
  formatarInteiro,
  formatarPercentual,
  formatarProdutividade,
} from "@/lib/formato";
import { useBuscaAtual } from "@/lib/navegacao";
import { nomeCurto, valorDoIndicador } from "@/lib/pam";
const SITUACAO: Record<string, string> = {
  presente: "Com produção",
  sem_producao: "Zero registrado: sem produção",
  suprimido: "Sem informação: dado não divulgado pelo IBGE",
  sem_registro: "Sem registro no ano",
};
export function TelaMunicipio({ cod, ano, referencia }: { cod: string; ano: number; referencia: Ref }) {
  const busca = useBuscaAtual();
  const tentarDeNovo = useTentarDeNovo();
  const territorio = `municipio:${cod}`;
  const nomes = useTerritorios("municipio", "PB");
  const nome = nomeCurto(
    nomes.data?.territorios.find((item) => item.territorio_id === territorio)?.nome ?? `Município ${cod}`,
  );
  const panorama = usePanorama(territorio, ano);
  const area = useSerie(territorio, "area_colhida_ha");
  const municipios = useMunicipios(ano, "area_colhida_ha", "desc");
  const insights = useInsights(territorio, ano, referencia);
  const dados = panorama.data;
  const consultasDaTela = [panorama, area, municipios, insights];
  const emFalha = consultasDaTela.find((consulta) => consulta.isError);
  const inexistente = panorama.error instanceof ErroApi && panorama.error.status === 404;
  const situacao = dados?.situacao ?? "";
  const ehZero = situacao === "sem_producao";
  const semInformacao = situacao === "suprimido" || situacao === "sem_registro";
  const produtores = (municipios.data?.itens ?? []).filter((item) => item.situacao === "presente");
  const posicao = produtores.findIndex((item) => item.territorio_id === territorio) + 1;
  const participacao = valorDoIndicador(dados, "participacao_municipio_area_pb");
  const pontos = useMemo(
    () => (area.data?.pontos ?? []).map((ponto) => ({ ano: ponto.ano, valor: ponto.valor, situacao: ponto.situacao })),
    [area.data],
  );
  const destaque = useMemo(() => {
    const ponto = pontos.find((item) => item.ano === ano);
    if (ponto === undefined || ponto.valor === null) return undefined;
    return { ano, rotulo: `${ano}: ${formatarHectares(ponto.valor)}` };
  }, [pontos, ano]);
  const titulo = semInformacao
    ? `${nome} em ${ano}: sem informação, dado não divulgado`
    : ehZero
      ? `${nome} em ${ano}: zero registrado, sem produção de cana`
      : `${nome} em ${ano}: ${formatarHectares(dados?.area_colhida_ha ?? null)} de cana, ${formatarPercentual(participacao)} da área da Paraíba`;
  return (
    <Pagina>
      <LinkRota destino="municipios" tamanho="pequeno">
        Voltar para os municípios
      </LinkRota>
      <CabecalhoPagina sobretitulo="Município da Paraíba" titulo={titulo}>
        <Texto>
          {SITUACAO[situacao] ?? ""}. A área colhida é a medida para comparar municípios.
        </Texto>
      </CabecalhoPagina>
      {inexistente && (
        <EstadoAusente titulo={`Não encontramos o município ${cod}`}>
          <Texto>Confira o código no endereço ou escolha o município na lista da Paraíba.</Texto>
          <LinkRota destino="municipios">Ver os municípios</LinkRota>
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
            rotulo="Área colhida"
            valor={semInformacao ? "sem informação" : formatarHectares(dados.area_colhida_ha)}
            detalhe={{
              rotulo: "Produção",
              valor:
                dados.quantidade_produzida_t === null
                  ? "sem informação"
                  : `${formatarInteiro(dados.quantidade_produzida_t)} t`,
            }}
          />
          <Kpi
            rotulo="Participação na área da Paraíba"
            valor={semInformacao ? "sem informação" : formatarPercentual(participacao)}
          />
          <Kpi
            rotulo="Posição na área da Paraíba"
            valor={posicao > 0 ? `${posicao}º de ${produtores.length}` : "fora do ranking"}
            detalhe={{ rotulo: "Critério", valor: "área colhida" }}
          />
          <Kpi
            rotulo="Produtividade (informativa)"
            valor={formatarProdutividade(valorDoIndicador(dados, "produtividade_ponderada"))}
            detalhe={{ rotulo: "Aviso", valor: "valores municipais tendem a se repetir" }}
          />
        </Grade>
      )}
      <PainelInsights
        insights={insights.data}
        carregando={insights.isPending}
        aoTentarDeNovo={tentarDeNovo}
      />
      <Secao rotulo="Evidência">
        <Card>
          {area.isPending && <Carregando altura="grafico" aoTentarDeNovo={tentarDeNovo} />}
          {area.isSuccess && (
            <GraficoSerieAnual
              titulo="A área de cana neste município cresceu, ficou estável ou encolheu?"
              subtitulo="Área colhida (ha) por ano, ligada por linhas retas. Zero registrado aparece como 0; dado não divulgado fica hachurado."
              alt={`Linha da área colhida de ${nome} por ano, em hectares. ${destaque?.rotulo ?? `Em ${ano}, sem informação.`}`}
              unidade="ha"
              rotuloSerie={nome}
              pontos={pontos}
              baseZero
              destaque={destaque}
              formatarValor={formatarHectares}
              fonteTexto={FONTE_PAM}
            />
          )}
          <Texto tom="secundario" tamanho="pequeno">
            A produtividade municipal tem poucos valores distintos e não serve para ranquear
            municípios.
          </Texto>
        </Card>
      </Secao>
      <DefinicoesDaTela rota="municipio" />
      <EstadoDaVisao rota="municipio" busca={busca} />
    </Pagina>
  );
}
