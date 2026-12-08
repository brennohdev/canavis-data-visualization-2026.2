import { cva } from "class-variance-authority";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { ListaFila } from "@/components/ui/fila";
import { ListaDescricao } from "@/components/ui/lista-descricao";
import { LinkTexto } from "@/components/ui/link-texto";
import { NomeTecnico } from "@/components/ui/nome-tecnico";
import { Texto, type TextoProps } from "@/components/ui/texto";
import { Titulo } from "@/components/ui/titulo";
import type { MetodologiaResposta } from "@/lib/api";
import { ANCORA_DA_METODOLOGIA } from "@/lib/definicoes";
import { formatarData, formatarInstante } from "@/lib/mercado";
type Fonte = MetodologiaResposta["fontes"][number];
type Limitacao = MetodologiaResposta["limitacoes"][number];
type Indicador = MetodologiaResposta["indicadores"][number];
type Parametro = MetodologiaResposta["parametros"][number];
type Atualizacao = MetodologiaResposta["atualizacao"];
type TomSelo = "marca" | "fora" | "alerta";
const selo = cva("inline-flex items-center gap-1 rounded-full border bg-superficie px-2.5 py-0.5", {
  variants: {
    tom: {
      marca: "border-marca",
      fora: "border-dashed border-eixo",
      alerta: "border-dashed border-abaixo-texto",
    },
  },
});
const TOM_DO_SELO: Record<TomSelo, TextoProps["tom"]> = {
  marca: "marca",
  fora: "neutro",
  alerta: "erro",
};
const SENTIDO: Record<string, string> = {
  maior_melhor: "Maior é melhor",
  menor_melhor: "Menor é melhor",
  neutro: "Sem sentido de melhor ou pior",
};
const NIVEL: Record<string, string> = {
  uf: "UF",
  microrregiao: "microrregião",
  municipio: "município",
};
const NOME_DO_PARAMETRO: Record<string, string> = {
  fator_atr_acucar: "Fator de ATR do açúcar",
  fator_atr_etanol_anidro: "Fator de ATR do etanol anidro",
  fator_atr_etanol_hidratado: "Fator de ATR do etanol hidratado",
};
const SECOES = [
  { id: ANCORA_DA_METODOLOGIA.atualizacao, rotulo: "Quando os dados foram atualizados" },
  { id: ANCORA_DA_METODOLOGIA.fontes, rotulo: "Fontes e licenças" },
  { id: ANCORA_DA_METODOLOGIA.limitacoes, rotulo: "Limitações" },
  { id: ANCORA_DA_METODOLOGIA.indicadores, rotulo: "Definições dos indicadores" },
  { id: ANCORA_DA_METODOLOGIA.parametros, rotulo: "Parâmetros e premissas" },
] as const;
function SeloMetodologia({ tom, children }: { tom: TomSelo; children: ReactNode }) {
  return (
    <span className={selo({ tom })}>
      <Texto como="span" tamanho="pequeno" peso="seminegrito" tom={TOM_DO_SELO[tom]}>
        {children}
      </Texto>
    </span>
  );
}
export function SumarioMetodologia() {
  return (
    <nav aria-label="Sumário da metodologia">
      <ListaFila
        rotulo="Seções da metodologia"
        itens={SECOES.map((secao) => ({
          id: secao.id,
          conteudo: (
            <LinkTexto to="/metodologia" hash={secao.id} variante="contorno">
              {secao.rotulo}
            </LinkTexto>
          ),
        }))}
      />
    </nav>
  );
}
export interface IndiceIndicadoresProps {
  indicadores: readonly Indicador[];
}
export function IndiceIndicadores({ indicadores }: IndiceIndicadoresProps) {
  return (
    <nav aria-label="Índice de indicadores">
      <ListaFila
        rotulo="Indicadores"
        itens={indicadores.map((indicador) => ({
          id: indicador.id,
          conteudo: (
            <LinkTexto to="/metodologia" hash={indicador.id} tamanho="pequeno">
              {indicador.nome}
            </LinkTexto>
          ),
        }))}
      />
    </nav>
  );
}
export function AtualizacaoDosDados({ atualizacao }: { atualizacao: Atualizacao }) {
  return (
    <Card espaco="compacto" data-atualizacao>
      <ListaDescricao
        itens={[
          {
            rotulo: "Período dos dados de produção",
            valor:
              atualizacao.periodo_de_referencia_ate === null
                ? "não informado"
                : `até ${atualizacao.periodo_de_referencia_ate} (Produção Agrícola Municipal do IBGE)`,
          },
          {
            rotulo: "Última coleta nas fontes",
            valor:
              atualizacao.ultima_coleta === null ? (
                "não registrada"
              ) : (
                <Texto como="span" tamanho="herdado" peso="herdado" numerico>
                  {formatarInstante(atualizacao.ultima_coleta)}
                </Texto>
              ),
          },
          {
            rotulo: "Dados preparados para o app em",
            valor:
              atualizacao.processado_em === null ? (
                "não registrado"
              ) : (
                <Texto como="span" tamanho="herdado" peso="herdado" numerico>
                  {formatarInstante(atualizacao.processado_em)}
                </Texto>
              ),
          },
        ]}
      />
      <Texto tom="secundario" tamanho="pequeno">
        O período diz a que ano o dado se refere. A coleta diz quando o CanaVis buscou o dado na
        fonte. A preparação diz quando os dados foram organizados para o app. Cada fonte mostra a
        própria data de coleta na sua ficha.
      </Texto>
    </Card>
  );
}
export function FichaFonte({ fonte }: { fonte: Fonte }) {
  const data = fonte.dado_ate ?? (fonte.ultimo_ano === null ? null : String(fonte.ultimo_ano));
  return (
    <Card id={`fonte-${fonte.fonte_id}`} espaco="compacto" data-fonte={fonte.fonte_id}>
      <div className="flex flex-wrap items-center gap-2">
        <SeloMetodologia tom={fonte.em_uso ? "marca" : "fora"}>
          <span aria-hidden="true">{fonte.em_uso ? "●" : "○"}</span>{" "}
          {fonte.em_uso ? "Usada no app" : "Não usada no app"}
        </SeloMetodologia>
        {fonte.nao_oficial && (
          <SeloMetodologia tom="alerta">
            <span aria-hidden="true">▲</span> Fonte não oficial
          </SeloMetodologia>
        )}
        {fonte.licenca !== null && !fonte.termos_confirmados && (
          <SeloMetodologia tom="alerta">
            <span aria-hidden="true">▲</span> Termos não confirmados
          </SeloMetodologia>
        )}
      </div>
      <Titulo nivel={3}>{fonte.nome}</Titulo>
      <ListaDescricao
        itens={[
          {
            rotulo: "Termos de uso",
            valor: (
              <>
                {fonte.licenca ?? "Veja os termos de uso no site da fonte."}{" "}
                {fonte.termos_url !== null && (
                  <a
                    href={fonte.termos_url}
                    rel="noreferrer"
                    target="_blank"
                    className="text-marca underline underline-offset-2 hover:text-rampa-6"
                  >
                    Ver os termos
                  </a>
                )}
              </>
            ),
          },
          ...(data === null
            ? []
            : [
                {
                  rotulo: "Dado até",
                  valor: (
                    <Texto como="span" tamanho="herdado" peso="herdado" numerico>
                      {data.length === 4 ? data : formatarData(data)}
                    </Texto>
                  ),
                },
              ]),
          ...(fonte.coletado_em === null
            ? []
            : [
                {
                  rotulo: "Coletado em",
                  valor: (
                    <Texto como="span" tamanho="herdado" peso="herdado" numerico>
                      {formatarInstante(fonte.coletado_em)}
                    </Texto>
                  ),
                },
              ]),
          {
            rotulo: "Site da fonte",
            valor: (
              <a
                href={fonte.url}
                rel="noreferrer"
                target="_blank"
                className="text-marca underline underline-offset-2 hover:text-rampa-6"
              >
                Abrir o site
              </a>
            ),
          },
        ]}
      />
      {fonte.nota !== null && (
        <Texto tom="secundario" tamanho="pequeno">
          {fonte.nota}
        </Texto>
      )}
    </Card>
  );
}
export function CartaoLimitacao({ limitacao }: { limitacao: Limitacao }) {
  return (
    <Card id={limitacao.id} espaco="compacto" data-limitacao={limitacao.id}>
      <Titulo nivel={3}>{limitacao.titulo}</Titulo>
      <Texto>{limitacao.texto}</Texto>
      {limitacao.nome_tecnico != null && <NomeTecnico nome={limitacao.nome_tecnico} />}
    </Card>
  );
}
export interface FichaIndicadorProps {
  indicador: Indicador;
  nomeDaFonte: string;
}
export function FichaIndicador({ indicador, nomeDaFonte }: FichaIndicadorProps) {
  return (
    <Card id={indicador.id} espaco="compacto" data-indicador={indicador.id}>
      <Titulo nivel={3}>{indicador.nome}</Titulo>
      <Texto>{indicador.definicao}</Texto>
      {indicador.nome_tecnico != null && <NomeTecnico nome={indicador.nome_tecnico} />}
      <ListaDescricao
        itens={[
          {
            rotulo: "Como é calculado",
            valor: indicador.formula,
          },
          { rotulo: "Unidade", valor: indicador.unidade },
          { rotulo: "Atualização do dado", valor: indicador.periodicidade },
          { rotulo: "Leitura", valor: SENTIDO[indicador.sentido] ?? indicador.sentido },
          {
            rotulo: "Fonte",
            valor: (
              <>
                {nomeDaFonte}
                {indicador.ultimo_ano === null ? "" : `, até ${indicador.ultimo_ano}`}
              </>
            ),
          },
          ...(indicador.niveis.length === 0
            ? []
            : [{ rotulo: "Onde existe", valor: indicador.niveis.map((n) => NIVEL[n] ?? n).join(", ") }]),
          { rotulo: "Se faltar dado", valor: indicador.tratamento_ausencia },
        ]}
      />
      <div className="space-y-1">
        <Texto tamanho="pequeno" peso="seminegrito" tom="secundario">
          Limitações
        </Texto>
        <ul className="list-disc space-y-1 pl-5">
          {indicador.limitacoes.map((limitacao) => (
            <Texto como="li" key={limitacao} tamanho="pequeno">
              {limitacao}
            </Texto>
          ))}
        </ul>
      </div>
    </Card>
  );
}
export function FichaParametro({ parametro }: { parametro: Parametro }) {
  const tom: TomSelo = parametro.status === "premissa" ? "alerta" : "marca";
  return (
    <Card id={parametro.id} espaco="compacto" data-parametro={parametro.id}>
      <div className="flex flex-wrap items-center gap-2">
        <SeloMetodologia tom={tom}>
          {parametro.status === "premissa" ? "Premissa, não confirmada" : parametro.status}
        </SeloMetodologia>
      </div>
      <Titulo nivel={3}>{NOME_DO_PARAMETRO[parametro.id] ?? parametro.id}</Titulo>
      <ListaDescricao
        itens={[
          {
            rotulo: "Valor",
            valor: (
              <Texto como="span" tamanho="herdado" peso="herdado" numerico>
                {parametro.valor.toLocaleString("pt-BR", { maximumFractionDigits: 4 })}{" "}
                {parametro.unidade}
              </Texto>
            ),
          },
          { rotulo: "Origem", valor: parametro.origem },
        ]}
      />
    </Card>
  );
}
