# API de indicadores

Prefixo `/api/v1`. Todas as rotas são GET. Erros têm o formato `{"detail": "texto"}` (404, 422, 503).
O contrato está em `apps/api/openapi.json`; a documentação interativa fica em `/docs`.

| Rota | Parâmetros | O que devolve |
|---|---|---|
| `/saude` | nenhum | status, disponibilidade dos dados e último ano das fontes da gold |
| `/fontes` | nenhum | fontes gold e externas: primeiro e último ano, defasagem, rótulo ("estimativa" na CONAB), licença |
| `/territorios` | `nivel?`, `uf?` | territórios com nível, UF e tier |
| `/territorios/malha` | `nivel` (`uf` ou `microrregiao`), `uf?` | contornos (`areas` com `territorio_id` e `geometria` GeoJSON) e `atribuicao` do IBGE. Só há malha de UFs e de microrregiões da PB (`uf=PB` é obrigatório no segundo caso); outro nível ou UF devolve 422, arquivo ausente ou ilegível devolve 503. Os `territorio_id` são os mesmos de `/territorios` |
| `/indicadores/panorama` | `territorio`, `ano?` | indicadores do catálogo para o território no ano |
| `/indicadores/serie` | `territorio`, `indicador?`, `ano_inicial?`, `ano_final?` | pontos por ano e tendências (5, 10 e 21 anos, com e sem o último ano) |
| `/indicadores/ranking` | `nivel`, `indicador`, `ano?`, `uf?`, `ordem?`, `limite?` | itens ordenados. `indicador` aceita também `desvio_vs_grupo` (só tem valor para UF com grupo) |
| `/indicadores/mix` | `uf`, `ano_inicial?`, `ano_final?` | mix açúcar e etanol (produção, ATR, participação) |
| `/indicadores/tendencias` | `nivel` (`uf` ou `microrregiao`), `uf?`, `janela?` (5, 10 ou 21; padrão 10) | tendência de produtividade de cada território: classe, inclinação, intervalo de 95%, classe sem o último ano, inclinação da conferência robusta e `robusta_concorda`. Mesma função de `/indicadores/serie` (`canavis.domain.tendencia`); município devolve 422 |
| `/indicadores/sensibilidade-mix` | `uf` | safras com fatia de açúcar e preço em R$/t (média dos 12 meses antes da safra), faixa da reta e quatro leituras (níveis e variações, preço antes e durante a safra) com correlação, inclinação, intervalos por sorteio, probabilidade por permutação e ajustada. Preço do Banco Mundial e PTAX do BCB; sem mercado devolve `mercado_indisponivel`; menos de 8 safras devolve `dados_insuficientes`. Calculado na requisição, determinístico (semente fixa) |
| `/municipios` | `uf?`, `ano?`, `ordenar?`, `ordem?`, `micro?` | municípios, cobertura por situação. `micro` (código de 5 dígitos) filtra por microrregião, recalcula a cobertura e cada item traz `microrregiao`; microrregião desconhecida devolve 404 |
| `/insights` | `territorio?`, `ano?`, `ref?`, `meta?`, `mercado?` | textos, evidências e limitações por regra |
| `/prioridades` | `uf?`, `ano?`, `n?`, `mercado?` | até três achados do recorte ou recusa por cobertura |
| `/cenarios/simular` | `uf?`, `ano?`, `ref?`, `meta?`, `cambio?`, `ice?` | base e dois alternativos para a meta (P1) e para o açúcar em reais (P2), cenário ativo, série da janela e leitura com evidências e limitações |
| `/metodologia` | nenhum | parâmetros e indicadores do catálogo (cada indicador pode trazer `nome_tecnico`, o nome estatístico do método, exibido só nesta tela como «Nome técnico: …» e isento só aqui da lista de termos proibidos), `limitacoes` gerais (id, título, texto, `nome_tecnico` opcional), `fontes` com licença, `nao_oficial`, `em_uso` e nota (inclui as fontes fora do app, como o CEPEA) `grupos_de_fontes` (ordem e títulos) e `atualizacao` (`periodo_de_referencia_ate`, `ultima_coleta`, `processado_em`; instantes em UTC ou `null`). As `limitacoes` não trazem referências internas |
| `/filtros/municipios/sugestao` | `uf?`, `ano?`, `micro?`, `area_min?` | `resultados` com todos os filtros e `sugestao`: o primeiro filtro que, removido, devolve municípios (`area_min` antes de `micro`), com a contagem, ou `null` |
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

## Cenários
`GET /api/v1/cenarios/simular` não projeta produtividade (ADR 0020). Os parâmetros são hipóteses.
Sem `meta`, `cambio` e `ice`, devolve só a base e os dois alternativos.

| Parâmetro | Faixa | Observação |
|---|---|---|
| `uf` | sigla, padrão `PB` | 404 se desconhecida; 422 se a UF não tem grupo de escala |
| `ano` | 1900 a 2100, padrão o último da PAM | 404 se a UF não tem produção no ano |
| `ref` | `grupo` (padrão) ou `selecao` | define a referência da meta base. O alternativo 1 é a outra referência |
| `meta` | 40 a 100 t/ha | cria o cenário `ativo` de P1 |
| `cambio` | 2 a 10 R$/US$ | cria o cenário `ativo` de P2. Sem `ice`, usa o ICE da base |
| `ice` | 5 a 60 US¢/lb | cria o cenário `ativo` de P2. Sem `cambio`, usa a PTAX da base |

Fora da faixa, a API responde 422 com «informe de X a Y». Os limites moram em
`dominio/cenarios.py` e são validados no caso de uso `SimularCenarios`. O front repete os mesmos
valores em `lib/busca.ts` (`LIMITES_META`, `LIMITES_CAMBIO`, `LIMITES_ICE`) e um teste compara os dois.

Cenários de P1: **base** (média ponderada do grupo de escala), **alt1** (média ponderada das UFs
com dados, com aviso quando uma UF passa de 50% da produção), **alt2** (máximo da própria série
nos 11 anos até `ano`) e **ativo** (meta informada). Cada um traz distância à produtividade,
anos da janela em que a meta foi atingida e a leitura da regra R17.

Cenários de P2: **base** (último dia com ICE e PTAX em comum, variação em cerca de 90 dias),
**alt1** (câmbio +10%), **alt2** (ICE −15%) e **ativo**. R$/t = ICE (US¢/lb) × 22,0462 × câmbio.
Todo texto vem da regra R18 e inclui "não é previsão". Sem dados de mercado, `precos` vem vazio e
`data_preco` nulo; as metas continuam.

`leitura` reúne os textos do cenário em foco (o ativo, se houver; senão a base).

```bash
curl 'http://localhost:7860/api/v1/cenarios/simular?uf=PB&ano=2023&meta=70&cambio=6.2&ice=15'
```
A Tabela 3.2 é gerada por `python scripts/gerar_tabela_32.py` (ver [tabela-3.2-cenarios.md](tabela-3.2-cenarios.md)).

## Metodologia e sugestão de filtro
`/metodologia` vem do catálogo `config/indicadores.yaml` e das fontes de `/fontes`. O catálogo traz
cada medida com definição, unidade, periodicidade, como é calculada, tratamento de ausência e
limitações (inclusive PTAX, ICE, COT e USDA). A seção `fontes` traz nome de exibição, licença
confirmada, `termos_url` e `confirmada`. A seção `grupos_de_fontes` define a ordem: Produção e
área, Preços e câmbio, Mercado mundial e Outras (fontes não listadas caem em Outras).
As três datas de `atualizacao` são distintas: período dos dados (PAM até 2023), última coleta
(manifesto das fontes de mercado e `data/raw/coletas.json`) e processamento (`construido_em` de
`data/processed/construcao.json`). Ver ADR 0022.

Sugestão do que afrouxar, quando uma tela fica vazia (caso de uso `SugerirAfrouxamento`):

| Rota | Parâmetros | Ordem de afrouxamento |
|---|---|---|
| `/filtros/municipios/sugestao` | `uf`, `ano`, `micro`, `area_min` | `area_min`, `micro` |
| `/filtros/panorama/sugestao` | `ano` (obrigatório), `tier` (`grande`, `media`, `pequena`) | `tier`, depois outro `ano` (do mais recente) |
| `/filtros/prioridades/sugestao` | `ano` (obrigatório), `uf` | outro `ano`, depois `uf=PB` |

Resposta: `{resultados, sugestao: {filtro, resultados, valor} | null}`. `valor` traz o ano ou a UF
sugerida e é `null` quando o filtro só é removido. `micro` desconhecida e UF desconhecida devolvem
404; parâmetro inválido devolve 422.
```bash
curl 'http://localhost:7860/api/v1/filtros/prioridades/sugestao?uf=PB&ano=2003'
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
