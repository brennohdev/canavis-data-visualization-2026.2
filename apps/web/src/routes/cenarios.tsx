import { EstadoDaVisao } from "@/components/dados/estado-da-visao";
import { Pagina } from "@/components/ui/pagina";
import { Texto } from "@/components/ui/texto";
import { Titulo } from "@/components/ui/titulo";
import { useBuscaAtual } from "@/lib/navegacao";

export function TelaCenarios() {
  const busca = useBuscaAtual();
  return (
    <Pagina>
      <Titulo nivel={1}>Cenários</Titulo>
      <Texto tom="secundario">Conteúdo desta tela chega na Task 11.</Texto>
      <EstadoDaVisao rota="cenarios" busca={busca} />
    </Pagina>
  );
}
