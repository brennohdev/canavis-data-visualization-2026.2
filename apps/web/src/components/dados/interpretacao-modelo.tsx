import { useId } from "react";
import { Grade } from "@/components/ui/grade";
import { Texto } from "@/components/ui/texto";
import { Titulo } from "@/components/ui/titulo";
export interface InterpretacaoModeloProps {
  diz: readonly string[];
  naoDiz: readonly string[];
  avisos?: readonly string[];
}
export function InterpretacaoModelo({ diz, naoDiz, avisos = [] }: InterpretacaoModeloProps) {
  const base = useId();
  return (
    <Grade colunas="pares" data-interpretacao="modelo">
      <section aria-labelledby={`${base}-diz`} className="space-y-2">
        <Titulo nivel={3} id={`${base}-diz`}>
          O que isto diz
        </Titulo>
        <div className="leitura space-y-2 text-pretty">
          {diz.map((frase) => (
            <Texto key={frase} tamanho="leitura">
              {frase}
            </Texto>
          ))}
        </div>
        {avisos.length > 0 && (
          <ul className="space-y-1">
            {avisos.map((aviso) => (
              <Texto como="li" key={aviso} tamanho="pequeno" tom="secundario">
                {aviso}
              </Texto>
            ))}
          </ul>
        )}
      </section>
      <section aria-labelledby={`${base}-nao-diz`} className="space-y-2">
        <Titulo nivel={3} id={`${base}-nao-diz`}>
          O que isto não diz
        </Titulo>
        {naoDiz.length === 0 ? (
          <Texto tom="secundario">Sem ressalvas além das já informadas.</Texto>
        ) : (
          <ul className="list-disc space-y-1.5 pl-5 text-pretty marker:text-texto-secundario">
            {naoDiz.map((frase) => (
              <Texto como="li" key={frase}>
                {frase}
              </Texto>
            ))}
          </ul>
        )}
      </section>
    </Grade>
  );
}
