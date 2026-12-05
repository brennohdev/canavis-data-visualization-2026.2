# 0021 — Arquitetura em camadas da API

**Status:** Aceita
**Evidência:** `apps/api/src/canavis_api`, `apps/api/tests/test_arquitetura.py`

## Contexto

A fatia andante da API (#28) tinha `routers/` e `repositories/`. O repositório misturava
entidade, regra do intervalo de anos, tabela de UFs e acesso ao DuckDB. A configuração era um
singleton com `lru_cache` lido dentro das rotas, e a `main.py` conhecia `Settings`. Os testes
dependiam de `monkeypatch.setenv` e `cache_clear()`. O OpenAPI não descrevia as respostas.

## Decisão

**Camadas** (nomes em português, como o resto do código):

| Pacote | Conteúdo | Pode importar |
|---|---|---|
| `dominio/` | `Uf`, `uf_por_sigla`, `ProducaoUF`, enums e entidades de indicadores, `ErroDeDominio`, `ProducaoNaoEncontrada`, `DadosIndisponiveis`, `ConsultaDemorada`, `TerritorioNaoEncontrado`, `ParametroInvalido` | só stdlib |
| `aplicacao/` | portas (`ProducaoRepositorio`, `IndicadoresRepositorio`, `CalculoIndicadores`, `CatalogoRepositorio`), casos de uso nomeados por ação | `dominio` |
| `adaptadores/` | `CalculoCanavis` (funções de `canavis.domain`, pandas) e `CatalogoYaml` (`canavis.config`). Único pacote que importa `canavis` | `aplicacao.portas`, `dominio`, `canavis` |
| `repositorios/` | `GoldDuckDB`, `ProducaoDuckDB`, `IndicadoresDuckDB` (únicas que importam `duckdb`) | `aplicacao.portas`, `dominio` |
| `apresentacao/` | `ControladorBase`, controladores, esquemas Pydantic, `registrar_erros`, `montar_spa` | `aplicacao`, `dominio` |
| `composicao.py` | `create_app(settings=None)`, raiz de composição | todas |

`main.py` tem duas linhas (`create_app()`). Não cita `Settings`, `environ` nem `CANAVIS_*`.
`test_arquitetura.py` verifica essas regras por AST.

**D1. DI por construtor, feita à mão** em `composicao.py`. Sem container, sem `Depends` para
serviços, sem `lru_cache`. `Settings.from_env(env=None)` é a única leitura do ambiente. Os
testes passam um `Settings` pronto ou um repositório falso.

**D2. Sem regra fixa de anos.** `ANO_MIN` e `ANO_MAX` saíram da API. Ano sem linha na gold
vira `ProducaoNaoEncontrada` (404). Efeito aceito: com os parquet ausentes, `ano=1999` passa a
dar 503 (antes 404). A sigla desconhecida continua dando 404 antes de tocar nos dados. O
endpoint de anos disponíveis fica para a #30. No front, `ANO_MIN/ANO_MAX` de `lib/busca.ts`
seguem como fonte de verdade da URL (ADR 0014).

**D3. Esquemas Pydantic** (`ProducaoUFResposta`, `SaudeResposta`, `ErroResposta`) só na
apresentação. A entidade de domínio é um `dataclass(frozen=True)`. O JSON não mudou: mesmas
chaves, mesma ordem, nulos como `null`. O `/openapi.json` passa a descrever as respostas.

**Mapa de exceção para HTTP** (`apresentacao/erros.py`): `ProducaoNaoEncontrada` vira 404 e
`DadosIndisponiveis` vira 503, com corpo `{"detail": ...}`. O parquet ausente ou corrompido
(`duckdb.Error`) vira `DadosIndisponiveis`. O caminho vai só para o log, nunca para a resposta.

**Settings enxuto.** `port` e `log_level` saíram: a porta é do uvicorn (comando fixo do
Dockerfile) e a API deixa de ler `CANAVIS_PORT` e `CANAVIS_LOG_LEVEL`. Sem segredos e sem
caminho absoluto no código: os defaults são relativos (`data/processed`, `apps/web/dist`) e os
absolutos ficam no Dockerfile.

## Decisões da #30 (API de indicadores, DuckDB e contrato)
**D4. Formato de erro.** Mantém `{"detail": <texto>}` (o front já lê assim) em vez de
`application/problem+json`. O 422 do FastAPI vira `{"detail": "Valor inválido para «ano»: ..."}`
por um handler de `RequestValidationError`, sem eco da entrada e sem caminho interno. As rotas
declaram 404, 422 e 503 com `ErroResposta`, então o OpenAPI não anuncia `HTTPValidationError`.
**D5. Cálculo por porta.** `aplicacao/` só importa `dominio`. As funções puras de
`canavis.domain` (pandas) entram pela porta `CalculoIndicadores`, implementada em `adaptadores/`,
que converte `pd.NA` e `NaN` em `None` (NaN quebra o JSON). O catálogo YAML entra pela porta
`CatalogoRepositorio`. `test_arquitetura.py` ganhou duas regras: `canavis` só em `adaptadores/`
(exceção explícita e preexistente: `repositorios/mercado_ao_vivo.py`) e `adaptadores/` sem
`duckdb` nem `fastapi`.
**D6. DuckDB com views e limites.** `GoldDuckDB` abre uma conexão em memória, de forma
preguiçosa, com views `CREATE VIEW v_* AS SELECT * FROM read_parquet(...)` sobre a gold. O
caminho vem de `Settings`, nunca da requisição. Depois das views: `threads=1`,
`memory_limit=128MB`, `allowed_directories=[data_dir]`, `enable_external_access=false` e
`lock_configuration=true`. No duckdb 2.0.1 a leitura das views continua funcionando e a leitura
fora de `data_dir` falha. Cada requisição usa `cursor()`; toda consulta é SQL constante com
parâmetros; nomes de coluna vêm de dicionário fixo. Não se usou arquivo `.duckdb` persistente
somente leitura: exigiria artefato novo no build e a gold tem 1,3 MB. Sem pool.
**D7. Timeout.** `CANAVIS_QUERY_TIMEOUT_S` (padrão 5 s). Um `threading.Timer` chama
`cursor.interrupt()`; vira `ConsultaDemorada` e 503 com texto fixo. Qualquer `duckdb.Error` vira
`DadosIndisponiveis`; o detalhe vai só para o log.
**D8. Anos disponíveis.** Não há endpoint `/anos`. `GET /fontes` traz `primeiro_ano` e
`ultimo_ano` por fonte e é o endpoint de anos previsto em D2. O front não lê a API para
`ANO_MIN/ANO_MAX` (o schema zod da URL é síncrono, ADR 0014); `test_contrato_openapi.py` confere
que os anos da PAM em `/fontes` batem com `lib/busca.ts`.
**D9. Contrato congelado.** `apps/api/openapi.json` é gerado por `scripts/exportar_openapi.py`
(`make contrato`). `test_contrato_openapi.py` falha se `app.openapi()` divergir. No front,
`openapi-typescript` 7.13.0 gera `src/lib/api-tipos.d.ts` (`pnpm gerar:api`); o job `web` do CI
roda o comando e `git diff --exit-code` nesse arquivo. `lib/api.ts` deriva seus tipos do gerado.
Outras decisões de comportamento: tendência dentro de `/indicadores/serie`; cobertura como
`situacao` por ponto; território existente sem linha no ano dá 200 com `null` e
`sem_registro`; só território inexistente dá 404.

**Sem comentários.** `test_sem_comentarios.py` falha com qualquer comentário ou docstring em
`apps/api/src` e `apps/api/tests`.

## Contradições resolvidas

- Planejamento 7.2 listava `routers/, schemas/, services/, repositories/`. Ficam
  `apresentacao/, aplicacao/, dominio/, repositorios/`. `services` vira casos de uso nomeados
  por ação.
- ADR 0003 põe indicadores em `src/canavis/domain` e fala em `config/*.yaml`. O `dominio/` da
  API guarda só conceitos da fatia HTTP (UF, produção por UF, erros). Indicadores (#29) e
  engine (#34) ficam em `src/canavis/domain` e entram na API pela camada `aplicacao`. Caminhos
  de deploy seguem em variável de ambiente (`Settings.from_env`); `config/*.yaml` fica para
  fontes e regras.
- ADR 0013 pede DuckDB somente leitura com views. Resolvido na #30 (D6): views sobre os parquet
  e conexão travada (`lock_configuration`, acesso externo desligado).
- ADR 0018 item 5 (`CANAVIS_PORT` configurável): a API não lê mais essa variável.

## Consequências

- Testes de caso de uso rodam sem DuckDB e sem arquivos.
- Pontos de extensão: #29 funções em `src/canavis/domain` consumidas por novos casos de uso;
  #30 novos controladores (estendem `ControladorBase`), casos de uso e métodos de porta,
  export do OpenAPI, endpoint de anos disponíveis, views somente leitura; #31
  `src/canavis/sources/intl` e um repositório novo em `repositorios/` lendo `data/external`;
  #34 `src/canavis/domain/regras` chamada por um caso de uso de insights.
- `CANAVIS_PORT` e `CANAVIS_LOG_LEVEL`, que a API ignora, foram retiradas do `Dockerfile` e do
  `.env.example` na revisão do ADR 0018.
