# 0019 — Modelagem estatística e seus limites

**Status:** Aceita (Task 15)
**Evidência:** `docs/entrega-etapa3/planejamento-etapa3.md` (seção 8.2, extra 2)
**Ancora em:** ADR 0009 e 0011 (sem quebra estrutural confirmada; PB com p ajustado 0,0606)

## Decisão
- **Defensável:** tendência robusta (Theil-Sen ou OLS com erro-padrão) com intervalo e
  classificação sobe/estável/cai; `p_chow` com FDR já existente; clusterização dos tiers interpretada.
- **Exploratório, rotulado como tal:** sensibilidade do share de açúcar ao preço do açúcar
  em R$ (Spearman e regressão simples com IC por bootstrap, n da ordem de 20 safras).
- **Fora de escopo:** projeção de produtividade. A série tem 21 pontos e não há quebra
  confirmada; projetar seria confiança fabricada.
- Resultado nulo é reportado como nulo. Texto afirmativo de quebra é proibido por teste.
- **Leitura da tendência.** A média por fase (2003–12 e 2013–22) e o destaque de 2023 são a
  leitura principal; a inclinação é apoio. A classe é "sobe" ou "cai" só quando o IC 95% exclui
  zero, e "estável" nos demais casos. O texto avisa quando a classe muda ao retirar o último ano.
  Evidência: `scripts/analise_tendencia_base_municipal.py`.
- **Produtividade municipal** não entra em ranking: tem poucos valores distintos (13 entre 82
  municípios em 2023) e a quantidade deriva dela. A comparação entre municípios usa a área colhida.


## Implementação e limites (Task 15)
**Tendência.** Decisão: a classe continua vindo dos mínimos quadrados com erro-padrão e quantil t
(janelas de 5, 10 e 21 anos), porque é a regra já testada, usada pela R07 e verificada contra o
DAX. O estimador de Theil-Sen (mediana das inclinações entre todos os pares de anos) entra como
conferência de robustez, não como substituto: para sobe ou cai, se o sinal do Theil-Sen é o
oposto, a R07 acrescenta que o sentido não se confirma dando menos peso a anos atípicos, e a
tela diz que um ou dois anos podem estar puxando o resultado. Motivo de não trocar: com 5 a 10
pontos o intervalo do Theil-Sen é discreto e quase sempre inclui zero, o que apagaria a distinção
entre estável e sobe sem ganho de informação. Uma única função
(`canavis.domain.tendencia`) serve `/indicadores/serie`, `/indicadores/tendencias` e a R07; o
front só formata. Microrregiões com anos sem produção ficam «sem estimativa» (sem interpolar):
10 das 23 na janela de 10 anos.

**Sensibilidade do mix.** Fatia de açúcar no ATR (Conab) contra o preço mundial do açúcar em R$/t
(Banco Mundial em US$/kg × 1.000 × PTAX média mensal). Escolha do preço: a bolsa ICE do app só
tem dados desde 12/2016 (cerca de 9 safras) e licença restrita; o preço do Banco Mundial tem CC
BY 4.0 e série desde 1990, o que dá 21 safras (2005/06 a 2025/26; a 2026/27 está em andamento e
fica fora). O CEPEA fica de fora por licença não comercial. Agregação: média dos 12 meses
anteriores ao início da safra (setembro a agosto), definida antes de ver o resultado, com a
média da moagem (setembro a março) como verificação. Quatro leituras: níveis e variações de
um ano para o outro, em cada janela de preço. Correlação por postos e reta simples; intervalos
por sorteio com reposição das safras (5.000, semente 2026); probabilidade por permutação
(10.000) com ajuste de Holm sobre as quatro leituras. Uma leitura só é positiva ou negativa se o
intervalo da correlação e o da inclinação excluem zero; um sinal que some após o ajuste é
rotulado «sinal isolado» e não é tratado como achado.

**Resultado para a PB.** Níveis, preço antes da safra: ρ = 0,08 (intervalo de −0,40 a 0,52),
sem relação clara. Variações anuais: ρ = 0,29 (−0,25 a 0,71), sem relação clara. Preço durante a
moagem, níveis: ρ = 0,04, sem relação. Preço durante a moagem, variações: ρ = 0,48 (0,00 a 0,79),
p = 0,036 sem ajuste e 0,144 após o ajuste: sinal isolado. Resultado nulo, reportado como nulo.

**Limites (o que isto não diz).**
- Associação, nunca causa. Preço e mix podem andar juntos por câmbio, clima, contratos e etanol.
- Com 20 a 21 safras só uma relação forte seria detectada; ausência de sinal não prova ausência
  de efeito.
- O preço é o mundial do açúcar bruto em reais nominais (sem deflacionar), não o preço recebido
  pela usina. Níveis nominais em R$ carregam tendência de inflação e câmbio; por isso as variações
  anuais são uma das leituras.
- A fatia vem da Conab e é estimativa em todas as 22 safras da série (`situacao_levantamento = PREVISAO` em 470 de 470 linhas), sem marca de realizado. O gráfico rotula todos os pontos como «estimativa da Conab». Os fatores de ATR são premissas.
- As quatro leituras e a escolha da janela de preço são graus de liberdade do analista. A leitura
  principal foi fixada antes dos resultados, e o ajuste de Holm cobre as quatro.
- Não há projeção de produtividade nem recomendação de mix. A tela não usa os termos do método.
