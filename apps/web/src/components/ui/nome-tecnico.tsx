import { Texto } from "@/components/ui/texto";
export const SELETOR_NOME_TECNICO = "[data-nome-tecnico]";
export function NomeTecnico({ nome }: { nome: string }) {
  return (
    <Texto tom="secundario" tamanho="pequeno" data-nome-tecnico="">
      Nome técnico: {nome}
    </Texto>
  );
}
