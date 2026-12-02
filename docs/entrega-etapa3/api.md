# API de indicadores

Prefixo `/api/v1`. Todas as rotas são GET. Erros têm o formato `{"detail": "texto"}` (404, 422, 503).
O contrato está em `apps/api/openapi.json`; a documentação interativa fica em `/docs`.

| Rota | Parâmetros | O que devolve |
|---|---|---|
| `/saude` | nenhum | status, disponibilidade dos dados e último ano das fontes da gold |
| `/fontes` | nenhum | fontes gold e externas: primeiro e último ano, defasagem, rótulo ("previsão" na CONAB), licença |
| `/territorios` | `nivel?`, `uf?` | territórios com nível, UF e tier |
| `/indicadores/panorama` | `territorio`, `ano?` | indicadores do catálogo para o território no ano |
| `/indicadores/serie` | `territorio`, `indicador?`, `ano_inicial?`, `ano_final?` | pontos por ano e tendências (5, 10 e 21 anos, com e sem o último ano) |
| `/indicadores/ranking` | `nivel`, `indicador`, `ano?`, `uf?`, `ordem?`, `limite?` | itens ordenados. `indicador` aceita também `desvio_vs_grupo` (só tem valor para UF com grupo) |
| `/indicadores/mix` | `uf`, `ano_inicial?`, `ano_final?` | mix açúcar e etanol (produção, ATR, participação) |
| `/municipios` | `uf?`, `ano?`, `ordenar?`, `ordem?`, `micro?` | municípios, cobertura por situação. `micro` (código de 5 dígitos) filtra por microrregião, recalcula a cobertura e cada item traz `microrregiao`; microrregião desconhecida devolve 404 |
| `/insights` | `territorio?`, `ano?`, `ref?`, `meta?`, `mercado?` | textos, evidências e limitações por regra |
| `/prioridades` | `uf?`, `ano?`, `n?`, `mercado?` | até três achados do recorte ou recusa por cobertura |
| `/metodologia` | nenhum | parâmetros e indicadores do catálogo, com limitações |
| `/uf/{sigla}/producao` | `ano?` | produção da UF (rota da #28) |

Território tem o formato `nivel:codigo`, por exemplo `uf:25`. Ano omitido usa o último ano da PAM.
Território existente sem linha no ano devolve 200 com valores `null` e `situacao: "sem_registro"`.
O ranking municipal retorna 200 com `status: "base_insuficiente"` e `itens: []`
quando o recorte tem menos de cinco produtores. Nos demais rankings, `status` é `"ok"`.

## Exemplos

```bash
curl 'http://localhost:7860/api/v1/indicadores/panorama?territorio=uf:25&ano=2023'
curl 'http://localhost:7860/api/v1/indicadores/serie?territorio=uf:25&indicador=produtividade_t_ha'
curl 'http://localhost:7860/api/v1/indicadores/ranking?nivel=uf&indicador=produtividade_ponderada&limite=3'
curl 'http://localhost:7860/api/v1/municipios?uf=PB&ano=2023'
```

Os textos usam a referência da seleção por padrão. `ref=grupo` usa o tier quando
o território é uma UF com grupo. `meta` é dada em t/ha. `mercado=true` inclui a
leitura internacional quando há cobertura. O padrão de ambos os endpoints é a
Paraíba. Os limiares e os casos-limite estão na [Tabela 3.3](tabela-3.3-regras.md).

```bash
curl 'http://localhost:7860/api/v1/insights?territorio=uf:25&ano=2023&ref=grupo&meta=75'
curl 'http://localhost:7860/api/v1/prioridades?uf=PB&ano=2023&n=3'
```

## Regenerar o contrato

```bash
make contrato
```

O comando roda `scripts/exportar_openapi.py` (grava `apps/api/openapi.json`) e `pnpm gerar:api`
(grava `apps/web/src/lib/api-tipos.d.ts`). Commite os dois arquivos. O teste
`apps/api/tests/test_contrato_openapi.py` e o job `web` do CI falham se algum divergir.

## Limites de execução

Cada consulta tem tempo máximo de `CANAVIS_QUERY_TIMEOUT_S` (5 s); acima disso a resposta é 503.
O DuckDB usa uma thread e 128 MB, e lê só os parquet da gold.
