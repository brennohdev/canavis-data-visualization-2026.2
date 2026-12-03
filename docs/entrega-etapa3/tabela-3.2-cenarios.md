# Tabela 3.2 — Cenários de leitura

Gerada por `python scripts/gerar_tabela_32.py` a partir de `/api/v1/cenarios/simular`.
Não há projeção de produtividade. Os parâmetros são hipóteses de leitura.

Recorte: Paraíba, 2023, produtividade de 64,69 t/ha (IBGE PAM). Janela dos anos atingidos: 2013 a 2023.
Persona: Ricardo, gerente agrícola de usina na Paraíba.

## P1. Meta de produtividade (t/ha)

| Cenário | Valor do parâmetro | O que muda | Leitura e implicação para a persona |
|---|---|---|---|
| Base (P1) | 62,56 t/ha (média ponderada das UFs de porte parecido) | Distância: +2,13 t/ha (+3,4%); atingida em 1 de 11 anos | Com a meta de 62,56 t/ha (média ponderada das UFs de porte parecido), Paraíba em 2023 ficou 2,13 t/ha acima (64,69 t/ha). A meta foi atingida em 1 de 11 anos entre 2013 e 2023. Uma meta abaixo do realizado funciona como piso de manutenção. A meta do grupo é de manutenção: a conversa é sustentar o nível atual. |
| Alt. 1 (P1) | 77,90 t/ha (média ponderada das UFs com dados) | Distância: -13,21 t/ha (-17,0%); atingida em 0 de 11 anos | Com a meta de 77,90 t/ha (média ponderada das UFs com dados), faltaram 13,21 t/ha (16,96% da meta) para Paraíba em 2023 (64,69 t/ha). A meta foi atingida em 0 de 11 anos entre 2013 e 2023. Nenhum ano de 2013 a 2023 chegou a essa meta; o máximo foi 64,69 t/ha em 2023. A média das UFs é dominada por São Paulo, com 56,15% da produção; compare com cautela. A média das UFs serve de contexto, não de meta para a Paraíba. |
| Alt. 2 (P1) | 64,69 t/ha (máximo da própria série, 2013–2023) | Distância: 0,00 t/ha (0,0%); atingida em 1 de 11 anos | Com a meta de 64,69 t/ha (máximo da própria série, 2013–2023), Paraíba em 2023 ficou em linha: 64,69 t/ha. A meta foi atingida em 1 de 11 anos entre 2013 e 2023. A meta é o pico da própria série, de 2023: um ano isolado, não um patamar. O pico serve de teto de referência, não de meta de rotina. |

## P2. Açúcar em reais (ICE × câmbio)

Base: último dia com ICE e PTAX em comum, 01/12/2026. R$/t = ICE (US¢/lb) × 22,0462 × câmbio. É conversão aritmética, não é previsão.

| Cenário | Valor do parâmetro | O que muda | Leitura e implicação para a persona |
|---|---|---|---|
| Base (P2) | ICE 18,27 US¢/lb; câmbio R$ 5,57 | R$ 2.243/t; em 90 dias, +9,8% | Em 01/12/2026, o açúcar a 18,27 US¢/lb na bolsa de Nova York (ICE) e o dólar a R$ 5,57 equivalem a R$ 2.243/t. Em cerca de 90 dias, essa conversão subiu 9,81%. É uma conversão aritmética, não é previsão. Considera só ICE e câmbio; não inclui prêmio, frete, impostos nem custo. Referência de contexto para a leitura dos demais cenários. |
| Alt. 1 (P2) | ICE 18,27 US¢/lb; câmbio R$ 6,13 | R$ 2.467/t, +10,0% frente à base | Na hipótese (câmbio +10%), o açúcar a 18,27 US¢/lb na bolsa de Nova York (ICE) e o dólar a R$ 6,13 equivalem a R$ 2.467/t, 10,00% acima da base (R$ 2.243/t). É uma conversão aritmética, não é previsão. Considera só ICE e câmbio; não inclui prêmio, frete, impostos nem custo. Serve de pergunta para o comercial, não de recomendação de mix. Leitura de sensibilidade: o contexto ficaria mais favorável ao açúcar em reais. |
| Alt. 2 (P2) | ICE 15,53 US¢/lb; câmbio R$ 5,57 | R$ 1.907/t, -15,0% frente à base | Na hipótese (ICE −15%), o açúcar a 15,53 US¢/lb na bolsa de Nova York (ICE) e o dólar a R$ 5,57 equivalem a R$ 1.907/t, 15,00% abaixo da base (R$ 2.243/t). É uma conversão aritmética, não é previsão. Considera só ICE e câmbio; não inclui prêmio, frete, impostos nem custo. Serve de pergunta para o comercial, não de recomendação de mix. Sinaliza quando o contexto deixa de favorecer o açúcar; vira pergunta para o comercial. |
