# Tabela 3.3 — Regras de texto dinâmico

Gerada por `python scripts/gerar_tabela_33.py` a partir de `config/regras.yaml`.
Os limiares são hipóteses para calibração.

| Regra | Função | Condição | Modelo | Caso-limite |
|---|---|---|---|---|
| R01 | Descrever | Produtividade disponível no recorte | Recorte: {território}, {ano}. Produtividade de {x} t/ha (IBGE PAM, {ano}). | Sem produtividade, sugere escolher outro ano ou ampliar a janela. |
| R02 | Descrever | Referência de grupo ativa | Referência em {ano}: grupo {tier}, com {k} UFs com dados. | Com menos de 5 pares, sinaliza grupo pequeno e trata R05 como descrição. |
| R03 | Descrever | Fontes com último período diferente ou indisponibilidade no mercado | Último período por fonte: {fonte}: {período}. | Diferença de pelo menos 2 anos recebe atenção. ICE/PTAX indisponíveis entram no mesmo aviso. |
| R04 | Descrever | Base municipal da Paraíba | {n} de {N} municípios produzem cana em {ano}; {z} têm produção zero registrada e {s} estão sem informação (dado não divulgado pelo IBGE). | Distingue zero, supressão e ausência de registro. Menos de 5 produtores ou cobertura abaixo de 50% gera recusa. |
| R05 | Destacar | Desvio em relação à referência disponível | Em {ano}, a produtividade ficou {leitura} {referência}. | Menos de 2%: em linha. De 2% a menos de 5%: ligeiramente. A partir de 5%, destaca quando há suporte. |
| R06 | Destacar | Variação interanual >= 10% em módulo | Houve {alta/queda} de {x}% frente a {ano-1}. | **Ano anterior ausente:** omite; **variação > 2 desvios-padrão da série:** acrescenta "valor fora do padrão histórico" |
| R07 | Destacar | Classes de 5 e 10 anos diferem e ambos os IC de 95% excluem zero | Até {ano}, as tendências diferem: {inclinações e intervalos}. | Com menos de 8 pontos ou IC contendo zero, omite. Se a classe muda ao retirar o último ano, informa que a leitura depende dele. |
| R08 | Destacar | Meta ativa acima da produtividade observada | Em {ano}, faltaram {d} t/ha ({p}%) para a meta de {m} t/ha. | Sem meta, omite. Se acima do histórico, avisa desde quando. |
| R09 | Destacar | Razão melhor/pior de no mínimo 1,3 nas microrregiões da PB | Em {ano}, a produtividade das microrregiões da PB variou de {mínimo} a {máximo}. | Menos de 3 microrregiões ou mínimo zero: omite. Diferença no topo abaixo de 0,5 t/ha: informa empate técnico. |
| R10 | Destacar | Participação do açúcar no ATR comparada à mediana das UFs na safra | Na safra {safra}, o açúcar representa {s}% do ATR de {território}; mediana das UFs: {m}%. | Rotula previsão e fatores como premissas. Sem dados comparáveis, informa ausência. |
| R11 | Destacar | Variação em módulo de pelo menos 10% no produto ICE × PTAX em cerca de 90 dias | Até {data}, o açúcar em reais {direção} {x}% em cerca de 90 dias. | Usa datas comuns e informa atraso acima de 5 dias úteis aproximados. Sem par comparável, omite. |
| R12 | Sugerir | Cobertura histórica ou municipal abaixo de 50%, poucos pares/produtores ou produtividade ausente | Dados insuficientes para recomendar nesta combinação: {motivo}. | Impede ações no recorte e retorna a recusa em prioridades. |
| R13 | Sugerir | Desvio de pelo menos 5% abaixo da referência e tendência de 10 anos em queda com cobertura suficiente | Vale revisar a priorização de área e tratos em {território}; confira a área colhida ({ha} ha) antes de decidir. | Área ausente ou abaixo de 100 ha: registra cautela e não propõe ação. |
| R14 | Sugerir | R11 de alta recente e participação do açúcar abaixo da mediana em safra que não é previsão | Vale levar à reunião com o comercial uma pergunta sobre o mix da safra {safra}. | Sem preço/câmbio, com base insuficiente ou com previsão, omite. |
| R15 | Destacar | Países-referência (PSD): variação de estoques finais ou exportações >= 10% vs safra anterior | O USDA estima {indicador} da {país} {x}% {maior/menor} que na safra anterior. | **País sem dado do ano corrente:** omite; nunca atribui causa a preço |
| R16 | Destacar | Ponto candidato disponível no último ano da série PAM | A série até {ano} tem um ponto candidato a mudança de regime em {candidato}. | Evidência exploratória, sem confirmação estatística. Não projeta a análise do arquivo para recortes históricos. |
