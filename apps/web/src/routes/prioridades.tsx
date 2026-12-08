import { CartaoPrioridade } from "@/components/dados/cartao-prioridade";
import { Carregando, ErroCarga, EstadoVazio } from "@/components/dados/estado-consulta";
import { DefinicoesDaTela } from "@/components/dados/definicoes-da-tela";
import { EstadoDaVisao } from "@/components/dados/estado-da-visao";
import { Kpi } from "@/components/dados/kpi";
import { LinkRota } from "@/components/dados/link-rota";
import { PainelLeitura } from "@/components/dados/painel-leitura";
import { CabecalhoPagina } from "@/components/ui/cabecalho-pagina";
import { Card } from "@/components/ui/card";
import { Fila } from "@/components/ui/fila";
import { Grade } from "@/components/ui/grade";
import { Pagina } from "@/components/ui/pagina";
import { Secao } from "@/components/ui/secao";
import { Texto } from "@/components/ui/texto";
import { ErroApi } from "@/lib/api";
import { sugestaoAplicavel } from "@/lib/sugestoes";
import { ANO_PADRAO } from "@/lib/busca";
import {
  usePrioridades,
  useSugestaoPrioridades,
  useTentarDeNovo,
  useTerritorios,
} from "@/lib/consultas";
import { useAtualizarBusca, useBuscaAtual } from "@/lib/navegacao";
import { ORIENTACAO_DA_RECUSA, encaminhamentoDa, type Encaminhamento } from "@/lib/prioridades";
function LinkDoCaso({ destino, sigla, acao }: Pick<Encaminhamento, "destino" | "acao"> & { sigla: string }) {
  if (destino === "uf") {
    return (
      <LinkRota destino="uf" sigla={sigla}>
        {acao}
      </LinkRota>
    );
  }
  return <LinkRota destino={destino}>{acao}</LinkRota>;
}
function titulo(nome: string, ano: number, casos: number, recusa: boolean): string {
  if (recusa) return `${nome} em ${ano}: sem base para recomendar casos`;
  if (casos === 0) return `${nome} em ${ano}: nenhum caso passa pelos critérios`;
  return `${nome} em ${ano}: ${casos} ${casos === 1 ? "caso" : "casos"} para levar à reunião`;
}
export function TelaPrioridades() {
  const busca = useBuscaAtual();
  const tentarDeNovo = useTentarDeNovo();
  const atualizar = useAtualizarBusca();
  const uf = busca.uf ?? "PB";
  const ano = busca.ano ?? ANO_PADRAO;
  const territorios = useTerritorios("uf");
  const nome = territorios.data?.territorios.find((item) => item.uf === uf)?.nome ?? uf;
  const consulta = usePrioridades(uf, ano);
  const itens = consulta.data?.itens ?? [];
  const recusa = itens.find((item) => item.severidade === "recusa");
  const casos = recusa === undefined ? itens : [];
  const semCasos = consulta.isSuccess && recusa === undefined && casos.length === 0;
  const sugestaoDaApi = useSugestaoPrioridades(uf, ano, semCasos);
  const sugestao = sugestaoAplicavel(
    sugestaoDaApi.data?.sugestao,
    { tela: "prioridades" },
    atualizar,
  );
  const sugestoes = casos.filter((item) => item.funcao === "sugerir").length;
  const mensagemDeErro = consulta.error instanceof ErroApi ? consulta.error.message : undefined;
  return (
    <Pagina>
      <LinkRota destino="panorama" tamanho="pequeno">
        Início
      </LinkRota>
      <CabecalhoPagina
        sobretitulo="Prioridades"
        titulo={consulta.isSuccess ? titulo(nome, ano, casos.length, recusa !== undefined) : `Prioridades de ${nome} em ${ano}`}
      >
        <Texto>
          Casos escolhidos pelas regras de leitura, com a ação sugerida e o link para a evidência. São
          pontos para conversar, não conclusões. Copie o link da barra de filtros para reabrir o mesmo
          resumo.
        </Texto>
      </CabecalhoPagina>
      {consulta.isError && (
        <ErroCarga mensagem={mensagemDeErro} aoTentarDeNovo={tentarDeNovo} />
      )}
      {consulta.isPending && <Carregando aoTentarDeNovo={tentarDeNovo} />}
      {consulta.isSuccess && (
        <>
          <Grade colunas="indicadores">
            <Kpi rotulo="Casos selecionados" valor={`${casos.length} de 3`} />
            <Kpi rotulo="Sugestões de ação" valor={String(sugestoes)} />
            <Kpi rotulo="Destaques" valor={String(casos.length - sugestoes)} />
            <Kpi rotulo="Recorte" valor={String(ano)} detalhe={{ rotulo: "UF", valor: nome }} />
          </Grade>
          {recusa !== undefined && (
            <PainelLeitura variante="completo" itens={[recusa]} />
          )}
          {recusa === undefined && casos.length > 0 && (
            <PainelLeitura>
              Os casos abaixo seguem a ordem das regras: primeiro as sugestões de ação, depois os
              destaques. Cada caso diz de onde vem e leva à evidência.
            </PainelLeitura>
          )}
          {semCasos && (
            <EstadoVazio sugestao={sugestao}>
              Nenhuma regra de destaque ou de sugestão se aplica a este recorte. Tente outro ano.
            </EstadoVazio>
          )}
          {recusa !== undefined && (
            <Secao rotulo="Recusa">
              <Card espaco="compacto" data-recusa="cobertura">
                <Texto>{ORIENTACAO_DA_RECUSA}</Texto>
                <Fila>
                  <LinkRota destino="metodologia" variante="contorno">
                    Ver a metodologia
                  </LinkRota>
                  <LinkRota destino="uf" sigla={uf} variante="contorno">
                    Ver a UF
                  </LinkRota>
                </Fila>
              </Card>
            </Secao>
          )}
          {casos.length > 0 && (
            <Secao rotulo="Casos">
              <Grade colunas="cenarios">
                {casos.map((item, indice) => {
                  const encaminhamento = encaminhamentoDa(item.regra_id);
                  return (
                    <CartaoPrioridade
                      key={item.regra_id}
                      posicao={indice + 1}
                      titulo={encaminhamento.rotulo}
                      leitura={item}
                    >
                      <LinkDoCaso
                        destino={encaminhamento.destino}
                        acao={encaminhamento.acao}
                        sigla={uf}
                      />
                    </CartaoPrioridade>
                  );
                })}
              </Grade>
            </Secao>
          )}
          <Secao rotulo="Detalhe">
            <Card espaco="compacto">
              <Texto tom="secundario">
                Para testar uma meta ou o preço do açúcar em reais, abra os cenários.
              </Texto>
              <Fila>
                <LinkRota destino="cenarios" variante="contorno">
                  Abrir os cenários
                </LinkRota>
                <LinkRota destino="metodologia" variante="contorno">
                  Ver a metodologia
                </LinkRota>
              </Fila>
            </Card>
          </Secao>
        </>
      )}
      <DefinicoesDaTela rota="prioridades" />
      <EstadoDaVisao rota="prioridades" busca={busca} />
    </Pagina>
  );
}
