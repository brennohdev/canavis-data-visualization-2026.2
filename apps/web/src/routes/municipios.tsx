import { useCallback, useMemo } from "react";
import {
  Carregando,
  ErroCarga,
  EstadoAusente,
  EstadoVazio,
} from "@/components/dados/estado-consulta";
import { DefinicoesDaTela } from "@/components/dados/definicoes-da-tela";
import { EstadoDaVisao } from "@/components/dados/estado-da-visao";
import { Kpi } from "@/components/dados/kpi";
import { ItemLegenda, Legenda } from "@/components/dados/legenda";
import { LinkRota } from "@/components/dados/link-rota";
import { PainelLeitura } from "@/components/dados/painel-leitura";
import { TabelaMunicipios } from "@/components/dados/tabela-municipios";
import { Botao } from "@/components/ui/botao";
import { CabecalhoPagina } from "@/components/ui/cabecalho-pagina";
import { Card } from "@/components/ui/card";
import { Fila } from "@/components/ui/fila";
import { Grade } from "@/components/ui/grade";
import { GraficoRanking, type ItemRanking } from "@/components/ui/grafico-ranking";
import { Pagina } from "@/components/ui/pagina";
import { Secao } from "@/components/ui/secao";
import { Texto } from "@/components/ui/texto";
import { ErroApi } from "@/lib/api";
import { FONTE_PAM } from "@/lib/fontes";
import { sugestaoAplicavel } from "@/lib/sugestoes";
import type { Ordem } from "@/lib/busca";
import {
  useTentarDeNovo,
  useMunicipios,
  useSugestaoMunicipios,
  useTerritorios,
} from "@/lib/consultas";
import { formatarHectares, formatarInteiro, formatarPercentual } from "@/lib/formato";
import { useAtualizarBusca, useBuscaAtual, useIrPara } from "@/lib/navegacao";
import { nomeCurto } from "@/lib/pam";
const POR_PAGINA = 20;
const NO_GRAFICO = 15;
const CONCENTRACAO = 5;
const ORDENACAO = {
  area: { ordenar: "area_colhida_ha", ordem: "desc" },
  participacao: { ordenar: "participacao_area_pb", ordem: "desc" },
  nome: { ordenar: "nome", ordem: "asc" },
} as const;
function plural(n: number, singular: string, pluralTexto: string): string {
  return n === 1 ? singular : pluralTexto;
}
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
  const tentarDeNovo = useTentarDeNovo();
  const atualizar = useAtualizarBusca();
  const irPara = useIrPara();
  const micro = busca.micro;
  const ordenacao = ORDENACAO[ordem];
  const tabela = useMunicipios(ano, ordenacao.ordenar, ordenacao.ordem, micro);
  const porArea = useMunicipios(ano, "area_colhida_ha", "desc", micro);
  const microrregioes = useTerritorios("microrregiao", "PB");
  const nomeMicro =
    micro === undefined
      ? undefined
      : nomeCurto(
          microrregioes.data?.territorios.find((item) => item.territorio_id === `microrregiao:${micro}`)
            ?.nome ?? `código ${micro}`,
        );
  const cobertura = tabela.data?.cobertura;
  const total =
    cobertura === undefined
      ? 0
      : cobertura.presente + cobertura.sem_producao + cobertura.suprimido + cobertura.sem_registro;
  const itens = (tabela.data?.itens ?? []).filter(
    (item) => areaMin === 0 || (item.area_colhida_ha ?? 0) >= areaMin,
  );
  const totalPaginas = Math.max(1, Math.ceil(itens.length / POR_PAGINA));
  const atual = Math.min(pagina, totalPaginas);
  const visiveis = itens.slice((atual - 1) * POR_PAGINA, atual * POR_PAGINA);
  const produtores = useMemo(
    () =>
      (porArea.data?.itens ?? []).filter(
        (item) => item.situacao === "presente" && (item.area_colhida_ha ?? 0) >= areaMin,
      ),
    [porArea.data, areaMin],
  );
  const grandes = produtores.slice(0, CONCENTRACAO);
  const concentracao = grandes.reduce((soma, item) => soma + (item.participacao_area_pb ?? 0), 0);
  const itensGrafico = useMemo<ItemRanking[]>(
    () =>
      produtores.slice(0, NO_GRAFICO).map((item) => ({
        id: item.territorio_id,
        rotulo: nomeCurto(item.nome),
        valor: item.area_colhida_ha,
        texto: `${formatarHectares(item.area_colhida_ha)} · ${formatarPercentual(item.participacao_area_pb)}`,
      })),
    [produtores],
  );
  const abrirMunicipio = useCallback(
    (id: string) => irPara("municipio", `/municipio/${id.replace("municipio:", "")}`),
    [irPara],
  );
  const consultasDaTela = [tabela, porArea];
  const emFalha = consultasDaTela.find((consulta) => consulta.isError);
  const vazio = tabela.isSuccess && itens.length === 0;
  const sugestaoDaApi = useSugestaoMunicipios(ano, micro, areaMin, vazio);
  const sugestao = sugestaoAplicavel(
    sugestaoDaApi.data?.sugestao,
    { tela: "municipios", areaMin },
    atualizar,
  );
  const local = nomeMicro === undefined ? "na Paraíba" : `na microrregião de ${nomeMicro}`;
  const titulo =
    cobertura === undefined
      ? "Onde está a base de cana na Paraíba"
      : `${cobertura.presente} de ${total} municípios produzem cana ${local} em ${ano}`;
  return (
    <Pagina>
      <LinkRota destino="uf" sigla="PB" tamanho="pequeno">
        Voltar para a Paraíba
      </LinkRota>
      <CabecalhoPagina sobretitulo="Onde está a base de cana" titulo={titulo}>
        {cobertura !== undefined && (
          <p>
            {cobertura.sem_producao} {plural(cobertura.sem_producao, "tem", "têm")} zero registrado e{" "}
            {cobertura.suprimido} {plural(cobertura.suprimido, "está", "estão")} sem informação (dado
            não divulgado pelo IBGE). Zero registrado e sem informação são situações diferentes.
          </p>
        )}
        {micro !== undefined && (
          <p>
            <Botao
              variante="discreto"
              onClick={() => atualizar((anterior) => ({ ...anterior, micro: undefined, pagina: 1 }))}
            >
              Ver a Paraíba inteira
            </Botao>
          </p>
        )}
      </CabecalhoPagina>
      {emFalha !== undefined && (
        <ErroCarga
          mensagem={emFalha.error instanceof ErroApi ? emFalha.error.message : undefined}
          aoTentarDeNovo={tentarDeNovo}
        />
      )}
      {tabela.isPending && <Carregando aoTentarDeNovo={tentarDeNovo} />}
      {cobertura !== undefined && (
        <Grade colunas="indicadores">
          <Kpi
            rotulo="Municípios que produzem"
            valor={formatarInteiro(cobertura.presente)}
            detalhe={{ rotulo: "Total", valor: `${formatarInteiro(total)} municípios` }}
          />
          <Kpi rotulo="Zero registrado" valor={formatarInteiro(cobertura.sem_producao)} detalhe={{ rotulo: "Leitura", valor: "sem produção" }} />
          <Kpi
            rotulo="Sem informação"
            valor={formatarInteiro(cobertura.suprimido + cobertura.sem_registro)}
            detalhe={{ rotulo: "Leitura", valor: "dado não divulgado, fora das médias" }}
          />
          <Kpi
            rotulo={porArea.isSuccess && grandes.length === 0 ? "Maiores na área" : `${grandes.length} maiores na área`}
            valor={
              porArea.isSuccess && grandes.length === 0
                ? "nenhum"
                : porArea.isSuccess
                  ? formatarPercentual(concentracao)
                  : formatarPercentual(null)
            }
            detalhe={{
              rotulo: "Base",
              valor: porArea.isSuccess && grandes.length === 0 ? "nenhum município atende ao filtro" : "área colhida da Paraíba",
            }}
          />
        </Grade>
      )}
      {porArea.isSuccess && grandes.length > 0 && (
        <PainelLeitura>
          {`Os ${grandes.length} maiores municípios concentram ${formatarPercentual(concentracao)} da área colhida da Paraíba. ${grandes[0] === undefined ? "" : `${nomeCurto(grandes[0].nome)} lidera com ${formatarHectares(grandes[0].area_colhida_ha)}.`}`}
        </PainelLeitura>
      )}
      <Secao rotulo="Evidência">
        <Card>
          {porArea.isPending && (
            <Carregando altura="grafico" aoTentarDeNovo={tentarDeNovo} />
          )}
          {vazio && <EstadoVazio sugestao={sugestao} />}
          {porArea.isSuccess && !vazio && produtores.length === 0 && (
            <EstadoAusente titulo="Nenhum município deste recorte produz cana">
              <p>
                Todos têm zero registrado ou dado não divulgado. Um zero registrado é produção
                nula; um dado não divulgado fica como sem informação.
              </p>
            </EstadoAusente>
          )}
          {porArea.isSuccess && !vazio && produtores.length > 0 && (
            <>
              <GraficoRanking
                titulo="Quais municípios concentram a base de cana?"
                subtitulo={`Área colhida em ${ano} (ha) e participação na área da Paraíba, os ${Math.min(NO_GRAFICO, produtores.length)} maiores.`}
                alt={`Barras horizontais de área colhida dos ${Math.min(NO_GRAFICO, produtores.length)} maiores municípios produtores em ${ano}, da maior para a menor.`}
                unidade="área colhida (ha) e participação"
                colunaRotulo="Município"
                itens={itensGrafico}
                cor="marca"
                aoSelecionar={abrirMunicipio}
                clicavel="Clique em uma barra para abrir o município."
                fonteTexto={FONTE_PAM}
              />
            </>
          )}
        </Card>
      </Secao>
      {!vazio && (
        <Secao rotulo="Detalhe">
          <Card>
            {tabela.isSuccess && (
              <>
                <Texto tom="secundario" tamanho="pequeno">
                  Valores municipais tendem a se repetir; use a área para comparar municípios.
                </Texto>
                <Legenda titulo="Como ler a ausência">
                  <ItemLegenda padrao="ausente">Sem informação (dado não divulgado): nunca é zero</ItemLegenda>
                </Legenda>
                <TabelaMunicipios
                  itens={visiveis}
                  legenda={`Municípios da Paraíba em ${ano}`}
                  comProdutividade
                  renderNome={(item) => (
                    <LinkRota destino="municipio" cod={item.territorio_id.replace("municipio:", "")}>
                      {nomeCurto(item.nome)}
                    </LinkRota>
                  )}
                />
                <Texto tom="secundario" tamanho="pequeno">
                  Página {atual} de {totalPaginas}, {itens.length} municípios
                </Texto>
                <Fila>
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
                </Fila>
              </>
            )}
          </Card>
        </Secao>
      )}
      <DefinicoesDaTela rota="municipios" />
      <EstadoDaVisao rota="municipios" busca={busca} />
    </Pagina>
  );
}
