import { useQueryClient } from "@tanstack/react-query";
import { LinkRota } from "@/components/dados/link-rota";
import { Botao } from "@/components/ui/botao";
import { CabecalhoPagina } from "@/components/ui/cabecalho-pagina";
import { Card } from "@/components/ui/card";
import { Fila } from "@/components/ui/fila";
import { Pagina } from "@/components/ui/pagina";
import { Texto } from "@/components/ui/texto";
export function PaginaNaoEncontrada() {
  return (
    <Pagina>
      <CabecalhoPagina sobretitulo="Erro 404" titulo="Não encontramos esta página">
        <Texto>O endereço pode ter mudado ou ter sido digitado de outro jeito.</Texto>
      </CabecalhoPagina>
      <Card espaco="compacto">
        <Texto tom="secundario">Estes caminhos levam aos dados:</Texto>
        <Fila>
          <LinkRota destino="panorama" variante="contorno">
            Ir para o Panorama
          </LinkRota>
          <LinkRota destino="municipios" variante="contorno">
            Ver os municípios
          </LinkRota>
          <LinkRota destino="metodologia" variante="contorno">
            Metodologia
          </LinkRota>
        </Fila>
      </Card>
    </Pagina>
  );
}
export interface ErroGlobalProps {
  error: unknown;
  reset: () => void;
}
export function ErroGlobal({ error, reset }: ErroGlobalProps) {
  const consultas = useQueryClient();
  function tentarDeNovo() {
    void consultas.resetQueries();
    reset();
  }
  return (
    <Pagina>
      <CabecalhoPagina sobretitulo="Algo deu errado" titulo="Esta tela não conseguiu abrir">
        <Texto>
          O problema ficou nesta tela. O resto do CanaVis segue funcionando, e os seus filtros
          continuam no endereço.
        </Texto>
      </CabecalhoPagina>
      <Card espaco="compacto" role="alert">
        <Fila>
          <Botao variante="primario" onClick={tentarDeNovo}>
            Tentar de novo
          </Botao>
          <LinkRota destino="panorama" variante="contorno">
            Ir para o Panorama
          </LinkRota>
          <LinkRota destino="metodologia" variante="contorno">
            Metodologia
          </LinkRota>
        </Fila>
        <details>
          <Texto
            como="summary"
            tamanho="pequeno"
            peso="seminegrito"
            tom="secundario"
            interativo
          >
            Detalhe técnico
          </Texto>
          <Texto tamanho="pequeno" tom="secundario">
            {error instanceof Error ? error.message : String(error)}
          </Texto>
        </details>
      </Card>
    </Pagina>
  );
}
