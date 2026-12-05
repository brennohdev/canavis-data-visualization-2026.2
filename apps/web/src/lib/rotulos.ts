import { ROTULO_DO_TIER, TIERS, type ChaveBusca, type TierSlug } from "./busca";
import { formatarDecimal, formatarInteiro } from "./formato";

export const ROTULO_FILTRO: Record<ChaveBusca, string> = {
  ano: "Ano",
  ref: "Referência",
  tier: "Porte das UFs",
  ind: "Indicador",
  janela: "Janela",
  meta: "Meta",
  cambio: "Câmbio",
  ice: "ICE",
  micro: "Microrregião",
  area_min: "Área mínima",
  ordem: "Ordem",
  pagina: "Página",
  uf: "UF",
  periodo: "Período",
};

export const TEXTO_REF: Record<string, string> = {
  selecao: "Seleção",
  grupo: "UFs de porte parecido",
  participacao: "Participação regional",
};

export const TEXTO_IND: Record<string, string> = {
  produtividade: "Produtividade",
  participacao: "Participação",
  mix: "Mix",
};

export const TEXTO_ORDEM: Record<string, string> = {
  area: "Área colhida",
  participacao: "Participação",
  nome: "Nome",
};

export const TEXTO_PERIODO: Record<string, string> = {
  "3m": "3 meses",
  "12m": "12 meses",
  "5a": "5 anos",
};
export const TEXTO_TIER: Record<string, string> = Object.fromEntries(
  (Object.keys(TIERS) as TierSlug[]).map((slug) => [slug, ROTULO_DO_TIER[slug]]),
);
export function rotuloDoGrupo(valor: string | null): string {
  const slug = (Object.keys(TIERS) as TierSlug[]).find((chave) => TIERS[chave] === valor);
  return slug === undefined ? "sem grupo" : ROTULO_DO_TIER[slug];
}

export function textoDoFiltro(chave: ChaveBusca, valor: string | number): string {
  const texto = String(valor);
  switch (chave) {
    case "ref":
      return TEXTO_REF[texto] ?? texto;
    case "tier":
      return TEXTO_TIER[texto] ?? texto;
    case "ind":
      return TEXTO_IND[texto] ?? texto;
    case "ordem":
      return TEXTO_ORDEM[texto] ?? texto;
    case "periodo":
      return TEXTO_PERIODO[texto] ?? texto;
    case "janela":
      return `${texto} anos`;
    case "meta":
      return `${formatarDecimal(Number(valor))} t/ha`;
    case "cambio":
      return `R$ ${formatarDecimal(Number(valor))}/US$`;
    case "ice":
      return `${formatarDecimal(Number(valor))} c/lb`;
    case "area_min":
      return `${formatarInteiro(Number(valor))} ha`;
    default:
      return texto;
  }
}
