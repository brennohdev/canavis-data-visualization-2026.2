import { useState } from "react";
import { ChipFiltro } from "@/components/dados/chip-filtro";
import { Botao } from "@/components/ui/botao";
import { CampoNumero } from "@/components/ui/campo-numero";
import { Texto } from "@/components/ui/texto";
import { ControleSegmentado } from "@/components/ui/controle-segmentado";
import { Seletor, type OpcaoSeletor } from "@/components/ui/seletor";
import {
  ANO_MAX,
  ANO_MIN,
  ESCOPO,
  INDS,
  JANELAS,
  LIMITES_CAMBIO,
  LIMITES_ICE,
  LIMITES_META,
  ORDENS,
  PERIODOS,
  PADROES,
  REFS,
  TIERS,
  VISIVEIS,
  validarChaves,
  type Busca,
  type ChaveBusca,
} from "@/lib/busca";
import { useAtualizarBusca, useBuscaAtual, useLinkCanonico, useRotaAtual } from "@/lib/navegacao";
import { resetarAoTrocarAno } from "@/lib/persistencia";
import {
  ROTULO_FILTRO,
  TEXTO_IND,
  TEXTO_ORDEM,
  TEXTO_PERIODO,
  TEXTO_REF,
  TEXTO_TIER,
  textoDoFiltro,
} from "@/lib/rotulos";

const OPCOES_ANO: readonly OpcaoSeletor[] = Array.from({ length: ANO_MAX - ANO_MIN + 1 }, (_, i) =>
  String(ANO_MAX - i),
).map((ano) => ({ valor: ano, rotulo: ano }));

const OPCOES: Partial<Record<ChaveBusca, readonly OpcaoSeletor[]>> = {
  ano: OPCOES_ANO,
  ref: REFS.map((valor) => ({ valor, rotulo: TEXTO_REF[valor] })),
  tier: [
    { valor: "", rotulo: "Todos" },
    ...Object.keys(TIERS).map((valor) => ({ valor, rotulo: TEXTO_TIER[valor] })),
  ],
  ind: INDS.map((valor) => ({ valor, rotulo: TEXTO_IND[valor] })),
  janela: JANELAS.map((valor) => ({ valor: String(valor), rotulo: `${valor} anos` })),
  periodo: PERIODOS.map((valor) => ({ valor, rotulo: TEXTO_PERIODO[valor] })),
  ordem: ORDENS.map((valor) => ({ valor, rotulo: TEXTO_ORDEM[valor] })),
};

const NUMEROS: Partial<Record<ChaveBusca, { rotulo: string; min: number; max?: number }>> = {
  meta: { rotulo: "Meta (t/ha)", ...LIMITES_META },
  cambio: { rotulo: "Câmbio (R$/US$)", ...LIMITES_CAMBIO },
  ice: { rotulo: "ICE (c/lb)", ...LIMITES_ICE },
  area_min: { rotulo: "Área mínima (ha)", min: 0 },
};

const MENSAGEM_COPIADO = "Link copiado";
const MENSAGEM_MANUAL = "Copie o endereço da barra do navegador";

export function BarraFiltros() {
  const rota = useRotaAtual();
  const busca = useBuscaAtual();
  const atualizar = useAtualizarBusca();
  const link = useLinkCanonico();
  const [mensagem, setMensagem] = useState("");
  const visiveis: readonly ChaveBusca[] = VISIVEIS[rota].filter((chave) => chave !== "uf");

  function mudar(chave: ChaveBusca, valor: string | number | undefined) {
    atualizar((atual) => {
      const proxima: Partial<Busca> = validarChaves(ESCOPO[rota], { ...atual, [chave]: valor });
      if (chave === "ano") return resetarAoTrocarAno(proxima);
      if (chave === "area_min" || chave === "ordem") return { ...proxima, pagina: undefined };
      return proxima;
    });
  }

  function limpar() {
    atualizar((atual) => {
      const retidas = ESCOPO[rota].filter(
        (chave) => !visiveis.includes(chave),
      );
      return { ...validarChaves(retidas, atual), pagina: undefined };
    });
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${link}`);
      setMensagem(MENSAGEM_COPIADO);
    } catch {
      setMensagem(MENSAGEM_MANUAL);
    }
  }

  const chips = visiveis.filter(
    (chave) => busca[chave] !== undefined && busca[chave] !== PADROES[chave],
  );

  return (
    <div role="group" aria-label="Filtros" className="border-t border-borda-suave bg-creme-funda">
      <div className="mx-auto w-full max-w-conteudo space-y-3 px-6 py-4">
        <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
          {visiveis.map((chave) => {
            const numero = NUMEROS[chave];
            const valor = busca[chave];
            if (numero !== undefined) {
              return (
                <CampoNumero
                  key={chave}
                  rotulo={numero.rotulo}
                  placeholder="opcional"
                  min={numero.min}
                  max={numero.max}
                  valor={typeof valor === "number" ? valor : undefined}
                  onChange={(novo) => mudar(chave, novo)}
                />
              );
            }
            if (chave === "periodo") {
              return (
                <ControleSegmentado
                  key={chave}
                  rotulo={ROTULO_FILTRO[chave]}
                  opcoes={OPCOES[chave] ?? []}
                  valor={valor === undefined ? "" : String(valor)}
                  onChange={(novo) => mudar(chave, novo)}
                />
              );
            }
            return (
              <Seletor
                key={chave}
                rotulo={ROTULO_FILTRO[chave]}
                opcoes={OPCOES[chave] ?? []}
                valor={valor === undefined ? "" : String(valor)}
                onChange={(novo) => mudar(chave, novo)}
              />
            );
          })}
          <div className="ml-auto flex items-center gap-2">
            <Botao onClick={limpar}>Limpar</Botao>
            <Botao onClick={() => void copiar()}>Copiar link</Botao>
          </div>
        </div>
        {chips.length > 0 && (
          <div className="flex flex-wrap items-center gap-3">
            <Texto como="span" tamanho="pequeno" peso="medio" tom="secundario">
              Filtros ativos
            </Texto>
            <ul aria-label="Filtros ativos" className="flex flex-wrap gap-2">
              {chips.map((chave) => (
                <ChipFiltro
                  key={chave}
                  nome={ROTULO_FILTRO[chave]}
                  valor={textoDoFiltro(chave, busca[chave] ?? "")}
                  onRemover={() => mudar(chave, undefined)}
                />
              ))}
            </ul>
          </div>
        )}
        <div role="status" className="empty:sr-only">
          {mensagem !== "" && (
            <Texto tamanho="pequeno" tom="secundario">
              {mensagem}
            </Texto>
          )}
        </div>
      </div>
    </div>
  );
}
