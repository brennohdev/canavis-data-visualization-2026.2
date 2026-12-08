import { cva, type VariantProps } from "class-variance-authority";
import { useEffect, useState, type ReactNode } from "react";
import { Botao } from "@/components/ui/botao";
import { Texto } from "@/components/ui/texto";
export const LIMITE_DEMORA_MS = 8000;
export const TEXTO_VAZIO = "Nenhum registro atende a esta combinação de filtros";
const carregando = cva("", {
  variants: {
    altura: {
      linha: "flex flex-wrap items-center gap-3",
      grafico: "flex min-h-64 flex-col justify-between gap-4 rounded-controle bg-creme p-4",
    },
  },
  defaultVariants: { altura: "linha" },
});
const BARRAS = ["w-11/12", "w-4/5", "w-2/3", "w-3/5", "w-2/5"] as const;
export interface CarregandoProps extends VariantProps<typeof carregando> {
  aoTentarDeNovo?: () => void;
  limiteMs?: number;
}
function useDemorou(limiteMs: number): boolean {
  const [demorou, setDemorou] = useState(false);
  useEffect(() => {
    const espera = setTimeout(() => setDemorou(true), limiteMs);
    return () => clearTimeout(espera);
  }, [limiteMs]);
  return demorou;
}
export function Carregando({
  altura,
  aoTentarDeNovo,
  limiteMs = LIMITE_DEMORA_MS,
}: CarregandoProps) {
  const demorou = useDemorou(limiteMs);
  return (
    <div
      role="status"
      aria-busy="true"
      data-esqueleto={altura ?? "linha"}
      className={carregando({ altura })}
    >
      {altura === "grafico" ? (
        <>
          <Texto tamanho="pequeno" tom="secundario">
            Carregando dados…
          </Texto>
          <div aria-hidden="true" className="space-y-3">
            {BARRAS.map((largura) => (
              <div
                key={largura}
                className={`h-4 animate-pulse rounded-controle bg-creme-funda motion-reduce:animate-none ${largura}`}
              />
            ))}
          </div>
        </>
      ) : (
        <>
          <span
            aria-hidden="true"
            className="size-3 animate-pulse rounded-full bg-marca motion-reduce:animate-none"
          />
          <Texto como="span" tamanho="pequeno" tom="secundario">
            Carregando dados…
          </Texto>
        </>
      )}
      {demorou && (
        <div className="flex flex-wrap items-center gap-3">
          <Texto tamanho="pequeno" tom="secundario">
            Está demorando mais do que o normal. Os dados ainda podem chegar.
          </Texto>
          {aoTentarDeNovo !== undefined && <Botao onClick={aoTentarDeNovo}>Tentar de novo</Botao>}
        </div>
      )}
    </div>
  );
}
export interface ErroCargaProps {
  mensagem?: string;
  aoTentarDeNovo?: () => void;
}
export function ErroCarga({ mensagem, aoTentarDeNovo }: ErroCargaProps) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-start gap-x-3 gap-y-2 rounded-controle border border-dashed border-abaixo-texto bg-superficie p-3 text-abaixo-texto"
    >
      <span aria-hidden="true">▲</span>
      <div className="flex-1">
        <Texto tamanho="pequeno" tom="erro">
          {mensagem ?? "Não foi possível carregar estes dados."}
        </Texto>
      </div>
      {aoTentarDeNovo !== undefined && <Botao onClick={aoTentarDeNovo}>Tentar de novo</Botao>}
    </div>
  );
}
export interface SugestaoVazio {
  texto: string;
  acao: string;
  aoAplicar: () => void;
}
export interface EstadoVazioProps {
  sugestao?: SugestaoVazio;
  children?: ReactNode;
}
export function EstadoVazio({ sugestao, children }: EstadoVazioProps) {
  return (
    <div
      role="status"
      data-estado="vazio"
      className="space-y-2 rounded-controle border border-dashed border-eixo bg-creme p-5"
    >
      <Texto peso="seminegrito">{TEXTO_VAZIO}</Texto>
      {children !== undefined && (
        <Texto como="div" tamanho="pequeno" tom="secundario">
          {children}
        </Texto>
      )}
      {sugestao !== undefined && (
        <div className="flex flex-wrap items-center gap-3">
          <Texto tamanho="pequeno" tom="secundario">
            {sugestao.texto}
          </Texto>
          <Botao onClick={sugestao.aoAplicar}>{sugestao.acao}</Botao>
        </div>
      )}
    </div>
  );
}
export interface EstadoAusenteProps {
  titulo: string;
  children?: ReactNode;
}
export function EstadoAusente({ titulo, children }: EstadoAusenteProps) {
  return (
    <div
      role="status"
      data-estado="ausente"
      className="space-y-2 rounded-controle border border-dashed border-eixo bg-creme p-5"
    >
      <Texto peso="seminegrito">{titulo}</Texto>
      {children !== undefined && (
        <Texto como="div" tamanho="pequeno" tom="secundario">
          {children}
        </Texto>
      )}
    </div>
  );
}
