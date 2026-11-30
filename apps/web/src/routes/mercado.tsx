import { EstadoDaVisao } from "@/components/dados/estado-da-visao";
import { Pagina } from "@/components/ui/pagina";
import { Texto } from "@/components/ui/texto";
import { Titulo } from "@/components/ui/titulo";
import { useBuscaAtual } from "@/lib/navegacao";

export function TelaMercado() {
  const busca = useBuscaAtual();
  return (
    <Pagina>
      <Titulo nivel={1}>Mercado</Titulo>
      <Texto tom="secundario">Conteúdo desta tela chega na Task 9.</Texto>
      <EstadoDaVisao rota="mercado" busca={busca} />
    </Pagina>
  );
}
