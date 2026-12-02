# 0020 — Parâmetros de cenário sem projeção

**Status:** Proposta
**Evidência:** `docs/entrega-etapa3/planejamento-etapa3.md` (seção 4)
**Ancora em:** ADR 0009/0011, ADR 0010

## Decisão
Parâmetros são hipóteses de leitura, não previsões.
- **P1 Meta de produtividade da PB** (slider de 40 a 100 t/ha, passo 1), puramente PAM.
- **P2 Preço do açúcar em reais:** US$/t = ICE (US¢/lb) x 22,0462; R$/t = US$/t x PTAX.
  Aritmética de conversão e variação, sem modelo. Todo texto traz a ressalva "não é previsão".
- **P3 Referência de comparação** (seleção, grupo, participação), herdada da Etapa 2.
- Janela da tendência (5, 10, 21 anos) é filtro, não cenário.
- O sinal de mercado é contexto para metas e para levar uma pergunta ao comercial; nunca
  "mude o mix" (coerência com o enquadramento descartado na Etapa 1).
- Paridade açúcar x etanol fica fora: falta preço do etanol na gold e a licença do CEPEA é
  não comercial.
- Tela com cenário ativo mostra selo "Cenário" e botão "voltar ao realizado".
## Implementação da #35
- `GET /api/v1/cenarios/simular` (caso de uso `SimularCenarios`, controlador `CenariosControlador`).
  Limites: meta de 40 a 100 t/ha, câmbio de 2 a 10 R$/US$ e ICE de 5 a 60 US¢/lb, validados no caso
  de uso e repetidos em `lib/busca.ts`.
- Textos pela engine de regras: R17 (meta) e R18 (açúcar em reais, com "não é previsão" sempre no
  texto). Ver a [Tabela 3.3](../entrega-etapa3/tabela-3.3-regras.md).
- P1 usa referência de grupo (base) e de seleção (alternativo 1) e o máximo da própria série em 11
  anos (alternativo 2). P3 (`ref`) troca a base e o alternativo 1.
- P2: alternativos fixos de câmbio +10% e ICE −15%, como na Tabela 3.2. A meta e os valores de P2
  informados pelo usuário viram o cenário "Seu cenário".
- Os controles são os campos numéricos da barra de filtros, não um slider.
- A Tabela 3.2 calculada fica em [tabela-3.2-cenarios.md](../entrega-etapa3/tabela-3.2-cenarios.md).

