import { Carregando, ErroCarga } from "@/components/dados/estado-consulta";
import { EstadoDaVisao } from "@/components/dados/estado-da-visao";
import {
  AtualizacaoDosDados,
  CartaoLimitacao,
  FichaFonte,
  FichaIndicador,
  FichaParametro,
  IndiceIndicadores,
  SumarioMetodologia,
} from "@/components/dados/metodologia";
import { CabecalhoPagina } from "@/components/ui/cabecalho-pagina";
import { Grade } from "@/components/ui/grade";
import { Pagina } from "@/components/ui/pagina";
import { Secao } from "@/components/ui/secao";
import { Texto } from "@/components/ui/texto";
import { ErroApi } from "@/lib/api";
import { useMetodologia, useTentarDeNovo } from "@/lib/consultas";
import { ANCORA_DA_METODOLOGIA } from "@/lib/definicoes";
import { useBuscaAtual, useRolarParaAncora } from "@/lib/navegacao";
export function TelaMetodologia() {
  const busca = useBuscaAtual();
  const tentarDeNovo = useTentarDeNovo();
  const consulta = useMetodologia();
  const dados = consulta.data;
  useRolarParaAncora(dados !== undefined);
  const nomesDasFontes = new Map(dados?.fontes.map((fonte) => [fonte.fonte_id, fonte.nome]));
  return (
    <Pagina>
      <CabecalhoPagina
        sobretitulo="Metodologia"
        titulo="De onde vêm os dados, como cada indicador é calculado e o que o CanaVis não afirma"
      >
        <Texto>
          Aqui estão as fontes e as licenças, como cada número é calculado e quais são os limites
          dos dados.
        </Texto>
      </CabecalhoPagina>
      {consulta.isError && (
        <ErroCarga
          mensagem={consulta.error instanceof ErroApi ? consulta.error.message : undefined}
          aoTentarDeNovo={tentarDeNovo}
        />
      )}
      {consulta.isPending && <Carregando aoTentarDeNovo={tentarDeNovo} />}
      {dados !== undefined && (
        <>
          <SumarioMetodologia />
          <Secao
            id={ANCORA_DA_METODOLOGIA.atualizacao}
            rotulo="Quando os dados foram atualizados"
            comoTitulo
          >
            <AtualizacaoDosDados atualizacao={dados.atualizacao} />
          </Secao>
          <Secao id={ANCORA_DA_METODOLOGIA.fontes} rotulo="Fontes e licenças" comoTitulo>
            <Texto tom="secundario">
              Cada fonte tem os próprios termos de uso e a própria data. Quando os termos não puderam
              ser confirmados, a ficha diz isso e indica onde consultar. As fontes estão agrupadas
              por assunto, das mais importantes para a usina para as de apoio. As telas de produção
              usam o IBGE, a Conab e a ANP. As fontes de mercado entram nas telas Mercado e Cenários.
            </Texto>
            {dados.grupos_de_fontes.map((grupo) => (
              <Secao key={grupo.id} id={`grupo-${grupo.id}`} rotulo={grupo.titulo} subsecao>
                <Grade colunas="fichas">
                  {dados.fontes
                    .filter((fonte) => fonte.grupo_id === grupo.id)
                    .map((fonte) => (
                      <FichaFonte key={fonte.fonte_id} fonte={fonte} />
                    ))}
                </Grade>
              </Secao>
            ))}
          </Secao>
          <Secao id={ANCORA_DA_METODOLOGIA.limitacoes} rotulo="Limitações" comoTitulo>
            <Texto tom="secundario">
              Estas ressalvas valem para todas as telas. Cada indicador traz, na sua definição, os
              limites próprios.
            </Texto>
            <Grade colunas="fichas">
              {dados.limitacoes.map((limitacao) => (
                <CartaoLimitacao key={limitacao.id} limitacao={limitacao} />
              ))}
            </Grade>
          </Secao>
          <Secao
            id={ANCORA_DA_METODOLOGIA.indicadores}
            rotulo="Definições dos indicadores"
            comoTitulo
          >
            <IndiceIndicadores indicadores={dados.indicadores} />
            <Grade colunas="fichas-longas">
              {dados.indicadores.map((indicador) => (
                <FichaIndicador
                  key={indicador.id}
                  indicador={indicador}
                  nomeDaFonte={nomesDasFontes.get(indicador.fonte_id) ?? indicador.fonte_id}
                />
              ))}
            </Grade>
          </Secao>
          <Secao id={ANCORA_DA_METODOLOGIA.parametros} rotulo="Parâmetros e premissas" comoTitulo>
            <Texto tom="secundario">
              Os fatores de conversão em ATR são premissas. Nenhum deles foi confirmado em fonte
              pública primária.
            </Texto>
            <Grade colunas="fichas">
              {dados.parametros.map((parametro) => (
                <FichaParametro key={parametro.id} parametro={parametro} />
              ))}
            </Grade>
          </Secao>
        </>
      )}
      <EstadoDaVisao rota="metodologia" busca={busca} />
    </Pagina>
  );
}
