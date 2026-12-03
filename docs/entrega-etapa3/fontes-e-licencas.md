# Fontes, licenças e metadados dos indicadores

Consulta feita em **02/12/2026**. Só entra no app o que foi lido na página oficial. Onde não foi
possível confirmar, o app diz isso e aponta o site da fonte. Isto não é parecer jurídico.

## 1. Licenças e termos de uso

| Fonte | Termos encontrados | Permite uso comercial? | Atribuição | Link consultado | Situação |
|---|---|---|---|---|---|
| IBGE (PAM, SIDRA, malhas) | Os termos do portal tratam de serviços. A licença dos dados não foi localizada. O Plano de Dados Abertos 2024–2025 cita o Decreto 8.777/2016, sem nomear licença | Não confirmado | Citar o IBGE (prática comum, não confirmada em texto) | [Termos de Uso](https://www.ibge.gov.br/acesso-informacao/acoes-e-programas/termos-de-uso.html) (lido só pelo Internet Archive; o site bloqueia leitura automática) | **Não confirmado** |
| Conab | Rodapé do site: Creative Commons Atribuição-SemDerivações 3.0. A página de dados abertos diz que a Conab está fora do Decreto 8.777/2016 | Não confirmado para a série | Citar a Conab | [Dados Abertos](https://www.gov.br/conab/pt-br/acesso-a-informacao/dados-abertos) | **Não confirmado** para a série. A cláusula SemDerivações pede checagem para os indicadores derivados |
| ANP | Termos do portal: reprodução permitida sem fins lucrativos, citando a fonte. Veda uso comercial de venda de serviços. Rodapé: CC BY-ND 3.0 | Restrito (ver texto) | Citação obrigatória, de preferência com link | [Termos de uso](https://www.gov.br/anp/pt-br/acesso-a-informacao/termos-de-uso-privacidade-e-seguranca-1) | Confirmado para o portal |
| BCB (SGS, PTAX) | Série 1, «Taxa de câmbio - Livre - Dólar americano (venda) - diário», licença ODbL no Portal de Dados Abertos. O texto do BCB diz que a taxa passou a se chamar PTAX (fechamento) em 1992 | ODbL não restringe uso comercial; exige atribuição e mesma licença para bases derivadas divulgadas | Citar o Banco Central | [Dataset](https://dadosabertos.bcb.gov.br/dataset/1-taxa-de-cambio---livre---dolar-americano-venda---diario), [resumo da ODbL](https://opendatacommons.org/licenses/odbl/summary/) | Confirmado |
| CEPEA/ESALQ | CC BY-NC: só uso não comercial, citando o autor | **Não** | Sim | [Licença de uso](https://www.cepea.org.br/br/licenca-de-uso-de-dados.aspx) | Confirmado. Fora do app |
| Yahoo Finance (SB=F) | Proíbe coleta automática e uso comercial sem permissão expressa | **Não** sem autorização | n/d | [Termos](https://legal.yahoo.com/us/en/yahoo/terms/otos/index.html) | Confirmado. O app a marca como fonte não oficial |
| ICE Futures U.S. (origem do preço) | Termos do site: licença pessoal e não comercial, sem coleta sistemática nem redistribuição | **Não** sem licença | n/d | [Termos de uso](https://www.ice.com/privacy-security-center/terms-of-use) | Confirmado para o site. Não há acordo de dados |
| FRED (preço do açúcar, série IMF) | Séries com aviso de copyright são de terceiros e exigem permissão para uso além do pessoal. A série PSUGAISAUSDM traz «Copyright © 2016, International Monetary Fund. Reprinted with permission» | Só com permissão do FMI | Citar FRED e o FMI | [Legal](https://fred.stlouisfed.org/legal/), [série](https://fred.stlouisfed.org/series/PSUGAISAUSDM) (lidos pelo Internet Archive) | Confirmado |
| Banco Mundial (Pink Sheet) | Licença padrão dos datasets: CC BY 4.0. **Task 15:** é o preço da análise de sensibilidade do mix (`acucar_mundo_wb` × PTAX), por ter licença que permite uso comercial e série desde 1990. A bolsa ICE (Yahoo) só tem dados desde 12/2016 e licença restrita | Sim | Sim | [Licenças públicas](https://datacatalog.worldbank.org/public-licenses) | Confirmado para a política geral; a página do Pink Sheet remete a ela |
| CFTC (COT) | «Government information at the CFTC website is in the public domain» e pede reconhecimento | Sim | Pedida | [Web Policy](https://www.cftc.gov/WebPolicy/index.htm) | Confirmado |
| USDA FAS (PSD) | Regra geral do usda.gov: maioria do conteúdo é domínio público, com pedido de crédito; parte do material tem copyright. O PSD Online não tem aviso próprio | Regra geral sim | «U.S. Department of Agriculture» | [Policies and Links](https://www.usda.gov/about-usda/policies-and-links) (Internet Archive) | **Não confirmado** para o PSD |

**Malhas do IBGE (mapas).** `scripts/baixar_malhas.py` baixa a API de malhas v3 do IBGE (`servicodados.ibge.gov.br/api/v3/malhas`), em qualidade intermediária, e grava UFs e as 23 microrregiões da PB em `data/geo/` (67 KiB e 28 KiB). A simplificação (Douglas-Peucker, 0,03° nas UFs e 0,006° nas microrregiões, 3 casas decimais) é nossa e vem dita na legenda do mapa: «Fonte: IBGE, Malhas Territoriais. Simplificação do CanaVis.». A página de documentação da API de malhas e a página de malhas territoriais do IBGE não trazem licença legível por leitura automática (a segunda bloqueou o acesso em 02/12/2026), então vale a mesma situação da linha IBGE da tabela acima: atribuição feita, licença **não confirmada**. O mapa roda sem rede externa: a API serve os arquivos do repositório. Risco R10: em 02/12/2026 a API ainda devolve as 23 microrregiões da PB e os códigos casam com `cod_microrregiao` de `dim_territorio`, então o plano de reserva (regiões imediatas pelo de-para de `dim_territorio`) não foi preciso. O script para com erro se os códigos deixarem de casar.
Pendências para decisão de produto: Yahoo/ICE e FRED/FMI restringem uso além do pessoal. Se o app virar
produto comercial, é preciso licenciar o preço do açúcar (ICE ou provedor autorizado) e o preço do FMI. A
Conab e a ANP têm SemDerivações no rodapé. A regra do `sources.yaml` (`license`) foi reescrita com este
conteúdo. O `dim_fonte_intl.parquet` e o `manifest.json` foram regravados a partir dela sem nova coleta.

## 2. Metadados de cada medida: decisão e fontes

**Decisão:** toda medida mostrada tem ficha própria no catálogo (`config/indicadores.yaml`) com nome,
definição, unidade, periodicidade, como é calculada, tratamento de ausência, fonte e limitações. PTAX,
ICE, COT e USDA ganharam fichas, além de «açúcar em reais». O campo `calculo` (`motor`, `tela`, `fonte`)
diz quem produz o número, e só `motor` declara `funcao` (o teste a resolve no domínio). Isso substituiu a
validação frouxa de `funcao`.

Referências:
- [W3C DCAT 3](https://www.w3.org/TR/vocab-dcat-3/): cada conjunto tem descrição, periodicidade, cobertura temporal, licença e datas de publicação e modificação.
- [Eurostat, metadados de referência ESMS](https://ec.europa.eu/eurostat/cache/metadata/EN/demo_pop_esms_it.htm): por estatística, inclui unidade de medida, período de referência, frequência, pontualidade, exatidão e processamento estatístico.
- [Banco Mundial, WDI](https://databank.worldbank.org/metadataglossary/world-development-indicators/series/EN.POP.DNST): ficha por série, com conceito e metodologia.
- [Portal de Dados Abertos do BCB](https://dadosabertos.bcb.gov.br/): cada série do SGS tem descrição conceitual e licença.
- Few (Information Dashboard Design) e Wexler et al. (The Big Book of Dashboards): recomendam definir medidas e fontes junto do painel. Não foram lidos nesta rodada; ficam como referência geral, sem citação de trecho.

## 3. Datas dos dados

Ver [ADR 0022](../decisoes/0022-metadados-de-atualizacao-dos-dados.md) e a seção 8 de [contrato-dados.md](contrato-dados.md).
