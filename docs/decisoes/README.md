# Registro de decisões de arquitetura (ADR)

Decisões relevantes do projeto ficam aqui, uma por arquivo, em ordem cronológica. O objetivo é
que a disciplina de "iterar e registrar a mudança" tenha lastro: quando uma escolha for
revista nas Etapas 2 ou 3, o motivo original estará documentado.

| # | Decisão | Status |
|---|---------|--------|
| [0001](0001-camadas-de-dados.md) | Organizar os dados em camadas bronze/silver/gold | Aceita |
| [0002](0002-fontes-publicas.md) | IBGE e CONAB como base; ANP como contexto; Comex fora | Aceita |
| [0003](0003-clean-architecture.md) | Separar domínio, fontes e pipeline com regra de dependência | Aceita |
| [0004](0004-granularidade-e-janela-temporal.md) | Granularidade por tipo de análise e janela temporal para tendência | Aceita |
| [0005](0005-vereditos-de-indicadores.md) | Vereditos de validação dos indicadores (mantém/ajusta/descarta) | Aceita |
| [0006](0006-tiers-de-comparacao-por-clusterizacao.md) | Tiers de comparação por clusterização (agrupar por escala, comparar por eficiência) | Proposta |
| [0007](0007-chuva-para-resiliencia-climatica.md) | Ancorar resiliência climática em dados de chuva (3 fontes testadas) | Rejeitada |
| [0008](0008-tratamento-etapa2.md) | Tratamento Etapa 2: classificação de ausência, defasagem da PAM e de-para territorial | Aceita |
| [0009](0009-serie-temporal-quebra-regime.md) | Decomposição histórica e limite da evidência de quebra | Aceita |
| [0010](0010-fontes-internacionais-preco-cambio.md) | Fontes internacionais de preço, câmbio e balanço por país (direção Etapa 3) | Aceita |
| [0011](0011-metodologias-de-quebra-estrutural.md) | Metodologias de quebra estrutural: confirmação endógena e manutenção do gate (Task 10, Etapa 2) | Aceita |
| [0012](0012-reestruturacao-gold-por-nivel.md) | Reestruturação da gold de produção em fatos por nível territorial | Aceita |
| [0013](0013-stack-etapa3.md) | Stack da Etapa 3: React + TypeScript, FastAPI, DuckDB, contêiner único | Aceita |
| [0014](0014-url-fonte-de-verdade-e-rotas.md) | URL como fonte de verdade e rotas | Aceita |
| [0015](0015-engine-de-regras-em-python.md) | Engine de regras de texto em Python e vocabulário calibrado | Proposta |
| [0016](0016-ingestao-internacional-snapshot-first.md) | Ingestão internacional snapshot-first | Aceita |
| [0017](0017-graficos-e-ui.md) | Bibliotecas de gráficos e UI (Plot/D3, Tailwind/shadcn) | Proposta |
| [0018](0018-deploy-e-reprodutibilidade.md) | Deploy e reprodutibilidade | Proposta |
| [0019](0019-modelagem-estatistica-e-limites.md) | Modelagem estatística e seus limites | Proposta |
| [0020](0020-cenarios-sem-projecao.md) | Parâmetros de cenário sem projeção | Proposta |
| [0021](0021-arquitetura-em-camadas-da-api.md) | Arquitetura em camadas da API (domínio, aplicação, apresentação, repositórios) | Aceita |
| [0022](0022-metadados-de-atualizacao-dos-dados.md) | Metadados de atualização dos dados (período, coleta, preparação) | Aceita |
