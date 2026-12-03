import type { LeituraSensibilidade, SensibilidadeMixResposta } from "@/lib/api";
const UMA_CASA = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const INTEIRO = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });
export interface TextoDoModelo {
  diz: string[];
  naoDiz: string[];
}
function numero(valor: number): string {
  return UMA_CASA.format(Object.is(valor, -0) ? 0 : valor);
}
function pontos(valor: number): string {
  return `${numero(valor)} pontos percentuais`;
}
export function leituraDe(
  dados: SensibilidadeMixResposta,
  base: LeituraSensibilidade["base"],
  janela: LeituraSensibilidade["janela_preco"] = "antes",
): LeituraSensibilidade | undefined {
  return dados.leituras.find((item) => item.base === base && item.janela_preco === janela);
}
function fraseDoPasso(leitura: LeituraSensibilidade): string | undefined {
  const { inclinacao, inclinacao_ic95_inferior: inferior, inclinacao_ic95_superior: superior } = leitura;
  if (inclinacao === null || inferior === null || superior === null) return undefined;
  const unidade =
    leitura.base === "niveis" ? "cada R$ 1.000 a mais por tonelada" : "cada alta de 10% no preço";
  const sentido = inclinacao >= 0 ? "a mais" : "a menos";
  const faixa = `de ${numero(inferior)} a ${numero(superior)} pontos percentuais`;
  const inclui =
    inferior < 0 && superior > 0
      ? " Essa margem inclui zero e até o sentido contrário."
      : "";
  return `Em média, ${unidade} veio com ${pontos(Math.abs(inclinacao))} de açúcar ${sentido} no ATR, mas a margem de incerteza vai ${faixa}.${inclui}`;
}
export function descricaoDosPontos(dados: SensibilidadeMixResposta): string {
  const leitura = leituraDe(dados, "niveis")?.leitura;
  if (leitura === "positiva") return "Os pontos tendem a subir para a direita: preço maior, fatia de açúcar maior.";
  if (leitura === "negativa") return "Os pontos tendem a descer para a direita: preço maior, fatia de açúcar menor.";
  return "Os pontos ficam espalhados, sem relação clara.";
}
export function textoDaSensibilidade(
  dados: SensibilidadeMixResposta,
  nome: string,
): TextoDoModelo | undefined {
  const niveis = leituraDe(dados, "niveis");
  const variacoes = leituraDe(dados, "variacoes");
  if (dados.status !== "ok" || niveis === undefined || niveis.status !== "ok") return undefined;
  const primeira = dados.safras[0]?.safra ?? "";
  const ultima = dados.safras[dados.safras.length - 1]?.safra ?? "";
  const escopo = `${niveis.n} safras, de ${primeira} a ${ultima}`;
  const diz: string[] = [];
  if (niveis.leitura === "positiva") {
    diz.push(
      `Nas safras em que o açúcar valeu mais em reais, a fatia de açúcar da ${nome} tendeu a ser maior (${escopo}).`,
    );
  } else if (niveis.leitura === "negativa") {
    diz.push(
      `Nas safras em que o açúcar valeu mais em reais, a fatia de açúcar da ${nome} tendeu a ser menor (${escopo}).`,
    );
  } else {
    diz.push(
      `Não encontramos relação clara entre o preço do açúcar em reais e a fatia de açúcar da ${nome} (${escopo}).`,
    );
  }
  const passo = fraseDoPasso(niveis);
  if (passo !== undefined) diz.push(passo);
  if (variacoes !== undefined && variacoes.status === "ok") {
    const mesma = variacoes.leitura === niveis.leitura;
    diz.push(
      mesma
        ? `Olhando só a variação de um ano para o outro, o resultado é o mesmo (${INTEIRO.format(variacoes.n)} comparações).`
        : `Olhando só a variação de um ano para o outro, o resultado muda: ${
            variacoes.leitura === "sem_relacao_clara" ? "também sem relação clara" : "há um sinal"
          } (${INTEIRO.format(variacoes.n)} comparações).`,
    );
  }
  if (dados.leituras.some((item) => item.leitura === "sinal_isolado")) {
    diz.push(
      "Em uma das quatro formas de conferir, apareceu um sinal fraco de relação positiva. Como testamos quatro formas, um sinal desses pode surgir por acaso, e ele não se repetiu nas outras. Por isso não o tratamos como achado.",
    );
  }
  const nulo = niveis.leitura === "sem_relacao_clara" || niveis.leitura === "sinal_isolado";
  const naoDiz = [
    nulo
      ? `Não diz que o preço não influencia o mix. Com ${niveis.n} safras, só uma relação forte apareceria. Ausência de sinal não é prova de ausência de efeito.`
      : "Não diz que o preço causa a mudança no mix, nem o contrário. Mostra só que os dois andaram juntos.",
    "Não diz qual mix escolher nem o que vai acontecer na próxima safra. Não é previsão.",
    "Não considera outros fatores, como câmbio, clima, contratos antigos, etanol e capacidade da usina.",
    "A fatia de açúcar de cada safra é a estimativa da Conab. A fonte não informa se a safra já tem o número final. O preço é o mundial, em reais de cada época, e não o que a usina recebe.",
  ];
  return { diz, naoDiz };
}
