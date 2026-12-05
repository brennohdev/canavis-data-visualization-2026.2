# CanaVis

Comparação regional da produção de cana-de-açúcar, com foco na Paraíba.

Aplicação web feita para a disciplina de Visualização de Dados (PSAE00218), do Departamento de
Economia da UFPB. Ela coloca a produtividade da cana da Paraíba ao lado da produtividade das demais UFs, mostra
onde está a base de cana dentro do estado e traz o contexto de mercado (câmbio, preço do açúcar e
posição dos fundos).

App publicado: <https://canavis.onrender.com>. O serviço gratuito dorme depois de 15 minutos sem
acesso e leva cerca de 1 minuto para acordar no primeiro clique.

## Para quem é

Para o **Ricardo**, gerente agrícola de uma usina na Paraíba (persona fictícia baseada em entrevista).
Ele decide plantio, tratos culturais e colheita, e hoje monta a comparação com outras regiões à mão,
em planilhas e boletins pagos. Antes das reuniões de planejamento de safra, ele quer saber:

- como a produtividade da Paraíba se compara à de UFs parecidas e como isso mudou nos últimos anos;
- quais microrregiões e municípios concentram a base de cana;
- o que o preço do açúcar em reais e uma meta de produtividade significam na prática.

O app mostra números com a fonte ao lado e não faz previsão. Os cenários são hipóteses de leitura.

## Dados e fontes

Todos os dados são públicos e já estão no repositório (pasta `data/`). Não é preciso baixar nada para
rodar o app.

| Fonte | Para que serve |
|---|---|
| IBGE, Pesquisa Agrícola Municipal (PAM) | Produtividade, produção e área colhida, por município, microrregião, UF e Brasil, ano a ano até 2023 |
| Conab | Açúcar, etanol e ATR por UF e safra (estimativa) |
| ANP | Vendas de etanol por UF e município |
| Banco Central do Brasil | Dólar PTAX (câmbio) |
| Yahoo Finance (açúcar nº 11 da bolsa ICE), FRED, Banco Mundial, USDA, CFTC | Preço do açúcar, produção e exportação por país, posição dos fundos |
| IBGE, malhas territoriais | Contornos dos mapas |

Licenças, termos de uso, datas de consulta e o que não foi possível confirmar estão em
[docs/entrega-etapa3/fontes-e-licencas.md](docs/entrega-etapa3/fontes-e-licencas.md). A tela
Metodologia do próprio app traz a definição de cada indicador.

## Como rodar

### Um comando, com Docker

Precisa do [Docker](https://docs.docker.com/get-docker/) com Compose. Não precisa instalar Python nem
Node.

```bash
git clone https://github.com/brennohdev/canavis-data-visualization-2026.2.git
cd canavis-data-visualization-2026.2
docker compose up --build
```

A primeira vez leva alguns minutos, porque o Docker baixa as imagens e compila o site. Quando o
terminal mostrar `Uvicorn running on http://0.0.0.0:7860`, abra <http://localhost:7860>. Para parar,
use `Ctrl+C` no terminal. Para remover o contêiner, `docker compose down`.

### Sem Docker, para desenvolver (`make dev`)

Precisa de [uv](https://docs.astral.sh/uv/), Node 24.13.0 e pnpm 12.23.0 (`corepack enable` já
instala o pnpm certo) e do `make` (macOS ou Linux; no Windows, use o Docker).

```bash
make dev
```

O comando instala as dependências, sobe a API em <http://localhost:7860> e o site em
<http://localhost:5173>. Abra o endereço da porta 5173: ele recarrega sozinho quando você edita o
código.

### Rodar como na publicação, sem Docker

```bash
uv sync --extra api
cd apps/web && pnpm install --frozen-lockfile && pnpm build && cd ../..
CANAVIS_STATIC_DIR=apps/web/dist .venv/bin/uvicorn canavis_api.main:app --port 7860
```

Abra <http://localhost:7860>. A API serve o site compilado e os dados no mesmo endereço.

### Configuração

Nada precisa ser configurado. As variáveis opcionais (pasta dos dados, modo ao vivo do mercado,
tempo limite das consultas) estão explicadas em [.env.example](.env.example). Mais detalhes, o
roteiro de publicação no Render e as rotas do app estão em
[docs/entrega-etapa3/como-executar.md](docs/entrega-etapa3/como-executar.md).

## Como está organizado

```
apps/
  api/            API em FastAPI com DuckDB (camadas: dominio, aplicacao, repositorios, apresentacao)
  web/            Site em React e TypeScript, gráficos em Observable Plot
config/           Catálogo de indicadores, regras de leitura, fontes e termos proibidos
data/
  processed/      Tabelas finais (parquet) lidas pela API
  external/       Cópias salvas das fontes de mercado
  geo/            Contornos dos mapas
  raw/, interim/  Dados brutos e tratados do pipeline
docs/             Entregas das etapas, decisões de arquitetura (ADR) e guias
notebooks/        Exploração e auditoria dos dados
scripts/          Utilitários (malhas, contrato da API, tabelas do relatório)
src/canavis/      Pipeline de dados e indicadores (domínio puro, fontes e construção das tabelas)
tests/            Testes do pipeline e do repositório
```

As decisões de arquitetura estão em [docs/decisoes](docs/decisoes/README.md). O guia visual e os
componentes do site estão em [docs/entrega-etapa3/catalogo-componentes.md](docs/entrega-etapa3/catalogo-componentes.md).

### Refazer as tabelas de dados

Só é preciso se você quiser reconstruir os dados a partir das fontes (precisa de internet):

```bash
uv sync
uv run canavis-pipeline
uv run canavis-intl refresh
```

O primeiro comando refaz as camadas `raw`, `interim` e `processed`. O segundo atualiza as cópias das
fontes de mercado. As tabelas já versionadas bastam para rodar o app.

## Testes

```bash
make test        # pytest (pipeline e API) e vitest (site)
make lint        # ruff, tsc e eslint
```

Teste do navegador, que inclui acessibilidade (axe) e teclado:

```bash
cd apps/web
pnpm install --frozen-lockfile
pnpm exec playwright install chromium   # uma vez por máquina
pnpm build                              # a API serve apps/web/dist
pnpm e2e
```

O CI do GitHub roda tudo isso, a busca por segredos (gitleaks) e o build da imagem Docker.

## Limitações

- Os dados do IBGE são anuais e vão até 2023. O app não projeta produtividade nem prevê preço.
- Não há dado por usina nem por fornecedor: os números são de município, microrregião e UF.
- O mix de açúcar e etanol vem de estimativa da Conab. Os fatores de conversão do CONSECANA ainda
  não foram confirmados.
- A divisão de 2013 nas séries é só uma forma de comparar duas épocas. Os testes não confirmam uma
  quebra.
- Algumas fontes de mercado restringem uso comercial (Yahoo Finance, ICE e FRED). O app é acadêmico e
  marca essas fontes. Ver [fontes e licenças](docs/entrega-etapa3/fontes-e-licencas.md).
- A licença dos dados do IBGE e da Conab não foi confirmada em texto.
- O serviço gratuito do Render dorme quando fica parado, então o primeiro acesso demora.

## Equipe e disciplina

- Alex Tavares Cordeiro
- Brenno Henrique Alves da Silva Costa
- Gustavo Henrique Rocha Oliveira

Visualização de Dados (PSAE00218), Departamento de Economia, Universidade Federal da Paraíba (UFPB).
Professor: Jorge Henrique Norões Viana.
