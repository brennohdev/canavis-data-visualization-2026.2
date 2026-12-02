# 0015 — Engine de regras de texto em Python e vocabulário calibrado

**Status:** Proposta
**Evidência:** `docs/entrega-etapa3/planejamento-etapa3.md` (seções 5 e 7.5)
**Ancora em:** ADR 0003, ADR 0009/0011 (sem quebra confirmada)

## Contexto
Os textos dinâmicos (descrever, destacar, sugerir) dependem de desvio vs grupo, tiers, FDR e
cobertura, que já vivem em Python e SQL.

## Decisão
- Regras como funções puras em `src/canavis/domain/regras/`, sem IO, expostas por
  `GET /api/v1/insights`. O front só renderiza.
- Cada insight retorna `{regra_id, funcao, texto, severidade, evidencias, limitacoes}`.
- Limiares em `config/regras.yaml`, tratados como hipótese a calibrar com o demandante.
- Vocabulário de observação ("houve", "ficou", "está"); nunca causal ou garantidor.
  Toda comparação traz referência e ano; hedge obrigatório com evidência exploratória.
- Testes: `pytest` parametrizado por regra e caso-limite, textos dourados (golden) e teste
  que proíbe verbos como "falhou", "culpa", "causou", "garante".

## Alternativa rejeitada
Engine em TypeScript no front: reage sem ida ao servidor, mas duplica cálculos e dificulta
testar com dados reais. O slider usa debounce de 250 ms.

## Implementação da #34

- A engine é pura. O adaptador da API carrega os limiares de `config/regras.yaml`.
  O caso de uso prepara o recorte a partir dos indicadores e compara séries só até
  o ano solicitado. A R07 exige dois IC 95% que excluem zero, em sentidos opostos.
  A R13 usa a classe de 10 anos e funciona de forma independente do alerta R07.
- R04 informa a cobertura da base municipal da Paraíba. R12 recusa ações se faltam
  dados no recorte, inclusive quando há menos de cinco produtores ou menos de 50%
  de cobertura. O ranking municipal usa o mesmo limiar de produtores e retorna
  `base_insuficiente` sem posições nesses recortes. A razão da R09 requer um mínimo positivo e registra empate no topo.
- R10 compara a mediana das UFs da mesma safra e explicita previsão e fatores de ATR
  como premissas. R11 compara a série recente de ICE × PTAX em datas comuns,
  com até sete dias de tolerância para a data inicial. O atraso em dias úteis
  usa dias de segunda a sexta. R14 exige sinal recente, safra comparável e base suficiente.
  R15 compara diretamente o `Market_Year` do USDA com o ano anterior.
- R16 só aparece para o último ano PAM com ponto candidato, pois a gold contém
  o resultado exploratório calculado com a série completa.
- `GET /api/v1/insights` aceita `territorio`, `ano`, `ref` (`selecao` ou
  `grupo`), `meta` positiva em t/ha e `mercado` (padrão falso). A tela de UF
  apresenta os textos e limitações retornados.
- `GET /api/v1/prioridades` aceita `uf`, `ano`, `n` (1 a 3) e `mercado`.
  Ordena sugestões e destaques do recorte. Textos descritivos ficam em insights. Cobertura insuficiente
  devolve a recusa. A tela de cenários e prioridades pertence à #35.
- A [Tabela 3.3](../entrega-etapa3/tabela-3.3-regras.md) é gerada com
  `python scripts/gerar_tabela_33.py` e conferida no CI. O contrato OpenAPI
  preserva a descrição 422 entre versões do Python; o cliente usa os tipos gerados.
- Os limiares, incluindo a área mínima inicial de 100 ha, são hipóteses.
  A revisão com duas pessoas continua pendente e tem um [roteiro de calibração](../entrega-etapa3/calibracao-regras.md).
## Extensão da #35
- R17 (leitura da meta de cenário) e R18 (açúcar em reais a partir de ICE e câmbio) ficam em
  `src/canavis/domain/regras/cenarios.py` e no catálogo. `dominancia_pct` (50) é o novo limiar.
- Correção: a R16 mostrava o ano candidato como 0. O repositório lia o sinalizador
  `ponto_candidato_quebra` da linha do ano consultado em vez do ano marcado na série.

