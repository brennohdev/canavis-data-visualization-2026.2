# Calibração das regras de texto da #34

**Status:** revisão do time pendente. Os limiares em `config/regras.yaml` são hipóteses iniciais.

| Caso para revisar | Evidência | Decisão que precisa ser registrada |
|---|---|---|
| PB em 2023, referência de grupo e de seleção | `/api/v1/insights?territorio=uf:25&ano=2023&ref=grupo` e o mesmo endereço com `ref=selecao` | Avaliar se 2% e 5% separam bem "em linha", "ligeiramente" e destaque. |
| Cobertura da PB em 2023 e recorte sem dados | R04 informa 82 produtores, 140 zeros e 1 suprimido. Recorte sem dados pode ser reproduzido com `ano=1900`. | Avaliar se cinco produtores, 50% de cobertura e a orientação de afrouxar são adequados. |
| Tendência e quebra estrutural | A R07 omite alerta para PB em 2023. `tests/test_regras.py` contém um caso simulado com ICs em sentidos opostos e sensibilidade ao último ano. | Confirmar se a linguagem distingue tendência, dependência do último ano e quebra exploratória. |
| Meta, área e microrregiões | Experimente `meta=75` no recorte da PB. Os testes incluem 99 ha, série incompleta e empate. | Revisar o piso de 100 ha para ação, razão 1,3 para dispersão e faixa de empate de 0,5 t/ha. |
| Mix e mercado | Use `mercado=true` para verificar o contexto disponível. Os textos dourados incluem sinais sintéticos e testes de ausência de ICE/PTAX. | Avaliar o corte de 10%, a tolerância de cinco dias úteis e a redação que leva uma pergunta ao comercial. |
| Ordem dos achados | `/api/v1/prioridades?uf=PB&ano=2023&n=3` | Conferir se há evidência suficiente para os achados e se a ordem favorece a pauta da reunião. |

Registre as duas revisões após a leitura e a execução dos casos.

| Pessoa do time | Data | Casos conferidos | Limiares mantidos ou alterados, com motivo |
|---|---|---|---|
| Pendente | | | |
| Pendente | | | |

Se houver ajuste, atualize o catálogo, gere novamente a Tabela 3.3 com
`python scripts/gerar_tabela_33.py` e rode `pytest tests/test_regras.py apps/api/tests/test_insights.py`.
