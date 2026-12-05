# 0022 — Metadados de atualização dos dados
**Status:** Aceita
**Evidência:** `src/canavis/pipeline/construcao.py`, `data/processed/construcao.json`, `apps/api/src/canavis_api/aplicacao/consultar_metodologia.py`

## Contexto
A tela de metodologia mostrava só a "última coleta" das fontes de mercado. A PAM ficava sem data, e
o cliente não distinguia o ano a que o dado se refere do dia em que ele foi buscado ou processado.

## Decisão
Três datas distintas, como no vocabulário DCAT do W3C, que separa `dct:temporal` (cobertura no
tempo), `dct:issued` e `dct:modified` (última alteração do recurso):
| Data | Significado | Onde nasce |
|---|---|---|
| Período dos dados | Ano a que o dado se refere (PAM até 2023) | Gold, por fonte |
| Coleta | Quando o CanaVis buscou o dado na fonte | `manifest.json` (mercado) e `data/raw/coletas.json` (extract) |
| Preparação | Quando a gold foi construída | `data/processed/construcao.json` (build) |

O build grava `construcao.json` com `construido_em`, as coletas conhecidas e linhas e SHA-256 de cada
tabela (linhagem). O relógio é um parâmetro de `build_all` e `extract_all`. O build é determinístico:
reconstruir a gold não muda nenhum parquet, só o `construido_em`. A API expõe as três datas em
`/metodologia` e mostra a coleta de cada fonte na ficha dela. Datas aparecem na data de Brasília.

## Consequências
- Coleta de IBGE, Conab e ANP aparece como "não registrada" até o próximo `extract`.
- Nenhum teste lê o relógio do sistema.
- Alternativa descartada: usar a data de modificação dos arquivos, que muda a cada checkout.
