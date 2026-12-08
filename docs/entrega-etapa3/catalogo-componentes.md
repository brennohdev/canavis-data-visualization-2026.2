# CanaVis — Catálogo de componentes (Etapa 3, Task 4)
Mini design system do front, em `apps/web/src/components`. Implementa os tokens de
`design-system.md` e a decisão de UI do ADR 0017. Conformidade regra a regra em
`conformidade-design-system.md`.
## Princípio
Rotas só compõem componentes. Toda classe CSS mora em `src/components/` (e `src/lib/utils.ts`).
Um componente não aceita `className` nem `style`; o que muda entre usos é uma variante com nome.
## Como a padronização é imposta
Três camadas, todas falham em `pnpm typecheck`, `pnpm lint` ou `pnpm test`:
1. **Tipos.** Os props dos componentes omitem `className` e `style`, e as variantes são uniões
   TypeScript geradas por `class-variance-authority`. Passar uma classe a um componente não compila.
2. **ESLint** (`apps/web/eslint.config.js`, sem plugin de Tailwind). Fora de `src/components/**`
   e `src/lib/utils.ts` ficam proibidos o atributo `className`, o atributo `style` e os imports de
   `clsx`, `class-variance-authority`, `tailwind-merge` e `@/lib/utils`. Em todo `src/**` ficam
   proibidos, dentro de strings, cor da paleta padrão do Tailwind (`bg-red-500`, `text-gray-700`,
   `bg-white`), hex literal e token só de forma usado como texto (`text-serie-2`, `text-abaixo`).
   Para texto, use a variante `-texto` (`text-abaixo-texto`). `eslint-plugin-jsx-a11y`
   (config `recommended`) cobre `src/**/*.tsx`.
3. **Teste que prova a regra.** `src/design-system/conformidade.test.ts` roda o ESLint com a
   configuração real sobre trechos violadores e exige a mensagem certa; um trecho correto não
   gera mensagem.
Também por teste: `src/test/sem-comentarios.test.ts` (zero comentários em `src`, exceto
`tokens.css`, que é CSS e fica fora).
## Componentes
Primitivos genéricos em `components/ui/`; componentes do domínio em `components/dados/`.
| Componente | Arquivo | Variantes | Quando usar |
|---|---|---|---|
| `Pagina` | `ui/pagina.tsx` | nenhuma | Raiz de toda rota. `<main id="conteudo">` em grade de uma coluna, largura máxima `max-w-conteudo` (75 rem) e espaçamento de 32 px entre blocos |
| `Titulo` | `ui/titulo.tsx` | `nivel` 1 (h1, 32 px, negrito, `text-balance`) 2 (h2, 14 px, secundário) ou 3 (h3, 18 px, ficha de metodologia) | Título da tela e de seções |
| `Texto` | `ui/texto.tsx` | `tom` padrao, secundario, erro, marca ou neutro; `tamanho` herdado, base, pequeno, leitura ou destaque; `peso` herdado, normal, medio, seminegrito ou negrito; `como` p, span, li, div, summary, dt, dd ou caption | Fonte canônica Inter e escala semântica para todo texto informativo, inclusive conteúdo dinâmico. Também centraliza entrelinha, peso, números tabulares e estado interativo |
| `LinkTexto` | `ui/link-texto.tsx` | `variante` texto, navegacao (aba com estado `aria-current`), marca (envolve a logo), contorno (pílula, usada em "Metodologia" no rodapé); `tamanho` base, pequeno | Link interno. Usa `createLink` do TanStack Router e mantém o tipo de `to`, `params` e `search` |
| `Card` | `ui/card.tsx` | `espaco` padrao (24 px), compacto (20 px) | Painel branco com borda suave, raio `rounded-painel` e sombra `shadow-painel` |
| `Kpi` | `dados/kpi.tsx` | direção da `variacao`: alta (▲, marca), queda (▼, abaixo-texto), estável (■, neutro) | Rótulo, valor em 36 px (`data-kpi`, tabular), `unidade` opcional, `variacao` opcional (sinal, seta e texto "Alta de" para leitor de tela, além da cor) e detalhe com `.num` |
| `PainelLeitura` | `dados/painel-leitura.tsx` | `variante` texto (bloco `.leitura`) e completo (`itens`: texto e limitações visíveis, `visiveis` padrão 2) | Texto dinâmico em Inter, variante semântica `leitura` de `Texto`, igual em todas as rotas. As duas variantes são `aria-live="polite"`; o completo traz o "Por que vejo isto?" |
| `PorQueVejoIsto` | `dados/painel-leitura.tsx` | nenhuma | `details` com regra, função, texto, evidências (rótulos de `lib/leitura.ts`) e limitações de cada item |
| `CartaoCenario` | `dados/cartao-cenario.tsx` | `ativo` (borda e anel da marca, não cor de dado) | Cenário comparado: etiqueta (Base, Alternativo, Seu cenário), valor em 36 px (`data-valor`), detalhes, texto da regra e limitações |
| `CartaoPrioridade` | `dados/cartao-prioridade.tsx` | nenhuma | Caso de `/prioridades`: posição, texto da regra, limitações, "Ação sugerida" com o link e "Por que vejo isto?" |
| `Legenda` e `ItemLegenda` | `dados/legenda.tsx` | `padrao` etanol, ausente, marca | Legenda com amostra (`aria-hidden`) e rótulo. Etanol e ausente usam hachura |
| `Carregando` | `dados/estado-consulta.tsx` | `altura` linha, grafico (esqueleto de 16 rem com barras) | `role="status"`, `aria-busy="true"`, "Carregando dados…". A animação respeita `prefers-reduced-motion`. Após 8 s mostra "Está demorando mais do que o normal" e, com `aoTentarDeNovo`, o botão "Tentar de novo" |
| `ErroCarga` | `dados/estado-consulta.tsx` | nenhuma | `role="alert"`, tom de erro. Mostra a mensagem da API ou "Não foi possível carregar estes dados." Com `aoTentarDeNovo`, mostra "Tentar de novo" |
| `EstadoVazio` | `dados/estado-consulta.tsx` | nenhuma | "Nenhum registro atende a esta combinação de filtros", complemento opcional e `sugestao` do backend (texto e botão que aplica) |
| `EstadoAusente` | `dados/estado-consulta.tsx` | nenhuma | Entidade que não existe (UF ou município desconhecido): título, explicação e caminho de volta |
| `PaginaNaoEncontrada` e `ErroGlobal` | `dados/pagina-erro.tsx` | nenhuma | 404 amigável e fallback do error boundary do roteador (`defaultNotFoundComponent`, `defaultErrorComponent`). O "Tentar de novo" do `ErroGlobal` reseta as consultas e remonta a tela |
| `DefinicoesDaTela` | `dados/definicoes-da-tela.tsx` | nenhuma | Região "Definições dos indicadores desta tela": um link `/metodologia#<id>` por indicador da rota (`lib/definicoes.ts`), mais Fontes e licenças e Limitações |
| `AtualizacaoDosDados`, `FichaFonte`, `CartaoLimitacao`, `FichaIndicador`, `FichaParametro`, `SumarioMetodologia`, `IndiceIndicadores` | `dados/metodologia.tsx` | nenhuma | Peças de `/metodologia`. Cada ficha tem `id` de âncora |
| `NomeTecnico` | `ui/nome-tecnico.tsx` | nenhuma | Linha secundária «Nome técnico: …» abaixo da explicação em português simples. Só aparece em `/metodologia` (fichas de indicador e limitações). Leva `data-nome-tecnico`, e é só esse elemento, nessa rota, que os testes de jargão (`config/termos-proibidos.json`) isentam. O campo `nome_tecnico` vem de `config/indicadores.yaml` e do payload de `/api/v1/metodologia` |
| `ListaDescricao` | `ui/lista-descricao.tsx` | nenhuma | `dl` de rótulo e valor, em uma coluna no celular e duas a partir de `sm` |
| `Botao` | `ui/botao.tsx` | `variante` primario, secundario, discreto (altura de 40 px, raio `rounded-controle`) | Ação que não navega. `type="button"` por padrão |
| `Seletor` | `ui/seletor.tsx` | nenhuma | `select` nativo com `label` associado. Props `rotulo`, `opcoes`, `valor`, `onChange(valor)` |
| `CampoNumero` | `ui/campo-numero.tsx` | nenhuma | `input` numérico com `label`. Só chama `onChange` com valor dentro de `min` e `max`, ou `undefined` ao esvaziar |
| `ChipFiltro` | `dados/chip-filtro.tsx` | nenhuma | Item de lista "Nome: valor" com botão "Remover filtro Nome" |
| `BarraFiltros` | `dados/barra-filtros.tsx` | nenhuma | Faixa "Filtros" colada ao cabeçalho, com o período em `ControleSegmentado`, os demais controles visíveis da rota, chips, Limpar e Copiar link. Toda mudança vira entrada no histórico |
| `AvisoAjuste` | `dados/aviso-ajuste.tsx` | nenhuma | `role="status"` com "Ajustamos o parâmetro X para o padrão (Y)." por parâmetro inválido da URL |
| `SeloCenario` | `dados/selo-cenario.tsx` | nenhuma | Selo "Cenário: meta 65 t/ha" com `data-cenario="ativo"` e botão "voltar ao realizado" |
| `NavegacaoPrincipal` | `dados/navegacao-principal.tsx` | nenhuma | `nav` com Panorama, Cenários, Mercado, Prioridades e Metodologia. A aba da seção atual leva `aria-current="page"`, fundo claro, texto da marca e barra inferior. Uf, microrregião, município e municípios contam como Panorama |
| `LinkRota` | `dados/link-rota.tsx` | `tamanho` base, pequeno; `variante` e `atual` repassadas ao `LinkTexto` | Link interno que leva só os parâmetros que persistem para o destino (`herdarBusca`) |
| `EstadoDaVisao` | `dados/estado-da-visao.tsx` | nenhuma | `details` recolhido com um `dl` dos parâmetros da rota em português |
| `TabelaMunicipios` | `dados/tabela-municipios.tsx` | nenhuma | Tabela com legenda: município, área colhida, participação e situação. Ausente aparece como "dado ausente" |
| `SeloFonte` e `ListaFontes` | `dados/selo-fonte.tsx` | `estado` ao vivo (●, borda da marca), snapshot (◆, borda do eixo), fora do ar (▲, borda tracejada) | Item de lista por fonte com rótulo em texto, nome, "Fonte não oficial" quando couber, data do dado, defasagem e data da coleta. Fora do ar acrescenta aviso em `role="status"` |
| `Grafico` | `ui/grafico.tsx` | nenhuma | Base dos gráficos (Observable Plot). Largura segue o cartão (`ResizeObserver`). `figure` com título (h2), unidade, SVG oculto da leitura, `RodapeFonte`, `role="img"` com texto alternativo e "Ver como tabela" |
| `GraficoSerie` | `ui/grafico-serie.tsx` | por série: `cor` marca, acucar, etanol, neutro e `traco` continuo ou tracejado | Uma ou mais linhas no tempo, com rótulo direto no fim de cada linha e tabela equivalente com uma coluna por série |
| `GraficoBarras` | `ui/grafico-barras.tsx` | `destaque` por barra | Barras horizontais com valor em texto em cada barra e tabela equivalente |
| `TabelaEquivalente` | `ui/tabela-equivalente.tsx` | nenhuma | Tabela com legenda, cabeçalho de coluna e de linha. Serve de alternativa a qualquer gráfico. Células aceitam elementos (botão que abre o território) |
| `GraficoRanking` | `ui/grafico-ranking.tsx` | `cor` neutra, marca ou sinal; `divergente`; `destaque`, `sentido` e `textoAcessivel` por item; `referencia` opcional | Barras horizontais ordenadas de uma medida só e domínio que inclui zero. A referência desenha linha e rótulo; `textoAcessivel` alimenta tooltip e tabela sem trocar a medida das barras. `ausente` desenha hachura e "sem informação". `aoSelecionar` torna a linha clicável e põe um botão por linha na tabela para navegação por teclado |
| `GraficoSerieAnual` | `ui/grafico-serie-anual.tsx` | `baseZero`; opcionais `fases`, `marco`, `destaque`, `referencia`, `metas` (linhas horizontais com rótulo; a ativa é contínua e as demais tracejadas) | Linha anual com segmentos retos (sem suavização), média por fase, marco exploratório, ano em destaque e série de referência tracejada. Ano sem informação fica hachurado e a linha quebra |
| `GraficoInclinacao` | `ui/grafico-inclinacao.tsx` | `oco` por linha | Inclinação com intervalo de 95% e zero marcado. A classe (sobe, estável, cai) vai em texto e símbolo |
| `GraficoMapa` | `ui/grafico-mapa.tsx` | `cortes` da rampa (seis classes); `destaque` por área; `rotuloNoMapa` opcional; `semProducao` por área; `rotuloSemProducao` e `rotuloAusente` na legenda | Coroplético em Observable Plot (`geo`, Mercator). Rampa sequencial verde de luminância decrescente (`--color-rampa-1` a `6`); sem informação usa a hachura `url(#hachura-ausente)` e sem produção de cana usa o cinza claro `--color-sem-producao` (definido em `marca.css`, contorno escuro acima de 3:1); nenhum dos dois entra na rampa nem vira zero. A legenda traz os dois, em texto, abaixo, borda escura na área em destaque, `aoSelecionar` na área e botão por linha na tabela equivalente (alternativa por teclado) |
| `GraficoSlope` | `ui/grafico-slope.tsx` | `destaque` por id; cor por movimento (ganhou, manteve, perdeu) | Duas épocas ligadas por linhas retas, com posição e valor em cada ponta e rótulos espalhados para não se sobrepor (`lib/slope.ts`). UF sem valor em um dos anos fica fora do desenho e aparece na tabela como «sem comparação». Não é o `GraficoInclinacao`, que mostra tendência estatística |
| `GraficoMultiplos` | `ui/grafico-multiplos.tsx` | `colunas`; classe da tendência por quadro (sobe, estável, cai) | Quadros pequenos em grade (facetas do Plot) com a mesma escala em x e y, linhas retas, referência tracejada e marca vertical em 2013. A tendência vai em palavra e símbolo; a tabela traz dois anos, a tendência e, por quadro, `leitura` (variação por ano e margem) e `aviso` opcional |
| `GraficoDispersao` | `ui/grafico-dispersao.tsx` | `pontos` (com `destacar` para rotular), `faixa` opcional (reta central e limites) | Pontos por observação, reta tracejada e faixa cinza da reta. Só os pontos destacados levam rótulo; todos aparecem no balão e na tabela. Título em forma de pergunta, fonte e «Ver como tabela» |
| `InterpretacaoModelo` | `dados/interpretacao-modelo.tsx` | `diz`, `naoDiz`, `avisos` opcional | Duas regiões nomeadas, «O que isto diz» com a variante `leitura` de `Texto` e «O que isto não diz» em lista na mesma família Inter. Usado nos dois modelos da Task 15. Os textos vêm de `lib/tendencias.ts` e `lib/sensibilidade.ts` e passam na lista de termos proibidos |
| `LegendaGrafico` | `ui/legenda-grafico.tsx` | `tom` rampa1 a rampa6, semProducao, ausente, ganhou, perdeu, manteve; `forma` quadro ou linha | Legenda em texto sob o gráfico. Entra em `Grafico` pela prop `legenda` |
| `VerMais` | `ui/ver-mais.tsx` | `titulo`, `descricao` opcional e `aoAbrir` | Seção recolhível sobre `<details>/<summary>` nativos (teclado e leitor de tela sem código extra). O conteúdo só é montado na primeira abertura, então o gráfico mede a largura já visível, e `aoAbrir` deixa a tela adiar a busca de dados. Guarda a regra de no máximo 3 gráficos visíveis por tela |
| `Pilha` | `ui/pilha.tsx` | nenhuma | Coluna de cartões com espaço de 20 px (o mapa fica sobre a tabela de pares no Panorama) |
| `Secao` | `ui/secao.tsx` | `comoTitulo` (rótulo vira h2), `subsecao` (rótulo vira h3) e `id` (âncora) | Região rotulada (Evidência, Detalhe) que ordena a narrativa da tela |
| `Fila`, `ListaFila` | `ui/fila.tsx` | nenhuma | Linha de ações e lista de links que quebra linha |
| `PainelInsights` | `dados/painel-insights.tsx` | nenhuma | Carrega a `/insights` no `PainelLeitura` completo |
| `TabelaPares` | `dados/tabela-pares.tsx` | nenhuma | UFs do mesmo grupo de escala com o valor ao lado, linha em foco com `aria-current` |

| `Logo` e `SimboloCanaVis` | `marca/logo.tsx` | `variante` completa, simbolo; `tamanho` pequeno, medio, grande | Marca final copiada de `docs/icons` para `public/marca`: a assinatura horizontal `canavis.png` aparece no cabeçalho e o símbolo `cana.svg` no rodapé, na variante isolada e no favicon. O runtime não lê `docs` |
| `CabecalhoSite` | `dados/cabecalho-site.tsx` | nenhuma | `<header>` com faixa de gradiente da marca, logo (link ao Panorama), frase de posicionamento (a partir de 1280 px), navegação e, abaixo, a barra de filtros |
| `RodapeSite` | `dados/rodape-site.tsx` | nenhuma | Fontes de dados, data do dado da PAM (`ANO_MAX`), nota sobre as datas de mercado e botão "Metodologia" |
| `Casca` | `ui/casca.tsx` | nenhuma | Layout raiz: link "Ir para o conteúdo", cabeçalho, conteúdo e rodapé em coluna de altura mínima da tela |
| `Faixa` | `ui/faixa.tsx` | nenhuma | Linha na largura do conteúdo para avisos e selo de cenário |
| `CabecalhoPagina` | `ui/cabecalho-pagina.tsx` | nenhuma | Sobretítulo com filete de marca, h1 que afirma o achado e subtítulo com o recorte |
| `Grade` | `ui/grade.tsx` | `colunas` indicadores (2 → 4 a partir de 1024 px), pares (1 → 2 a partir de 1280 px), cenarios (colunas de pelo menos 17 rem), fichas (colunas responsivas de pelo menos 28 rem, cartões comparáveis alinhados) e fichas-longas (uma coluna) | Grade de cartões com espaço de 20 px. `/metodologia` usa `fichas-longas` nas definições extensas para não criar lacunas entre cartões de alturas muito diferentes |
| `ControleSegmentado` | `ui/controle-segmentado.tsx` | nenhuma | `radiogroup` rotulado com `input[type=radio]` nativo; setas do teclado trocam a opção. Usado no período |
| `RodapeFonte` | `dados/selo-fonte.tsx` | nenhuma | Lista curta de fontes sob cada gráfico: marca (●, ◆, ▲), nome, estado e data do dado |
As classes globais `.leitura`, `.num`, `.hachura-ausente` e `.hachura-etanol` partem de
`src/styles/tokens.css`. `src/styles/marca.css` sobrescreve a família de `.leitura` com `inherit`,
aplica Inter a controles, tabelas, `summary` e texto SVG, e mantém `.faixa-marca` e
`.cabecalho-sombra`. `componentes.test.tsx` cobre as variantes e `conformidade.test.ts` impede
tipografia ad hoc em `components/dados`.
## O que entra depois, e em qual issue
Nada abaixo existe hoje. Cada item nasce junto com a tela que o usa.
| Componente | Issue |
|---|---|
| Componentes base de gráfico: `Grafico`, `GraficoSerie`, `GraficoBarras` e `TabelaEquivalente` nasceram na #36. Barras divergentes, ranking, série anual por fase e inclinação com intervalo nasceram na #33 (Task 9), sobre eles | #33 |
| Mapa coroplético, gráfico de inclinação entre duas épocas, quadros pequenos e legenda de gráfico nasceram na #38 (Task 14), sobre `Grafico` | #38 |
| Coroplético, slope e múltiplos pequenos, sobre os componentes base | #38 |
| Estados vazio, esqueleto e botão após 8 s | #37, entregue na Task 13 |
## Identidade visual (marca)
Os tokens novos moram em `src/styles/marca.css`, importado depois de `tokens.css`; a lista e o
motivo de cada um estão na seção 11 de `design-system.md`. Contraste dos pares novos:
`src/design-system/contraste-marca.test.ts`. A identidade final usa os arquivos fornecidos em
`docs/icons`, copiados para `public/marca`; a assinatura horizontal fica no cabeçalho e o símbolo
vetorial em `public/favicon.svg`. Nenhum componente de runtime depende de `docs`.
## Como criar um componente novo
1. Crie o arquivo em `components/ui/` (genérico) ou `components/dados/` (domínio).
2. Tipe os props com `Omit<ComponentProps<"tag">, "className" | "style">` e exponha só
   variantes nomeadas, por `cva`.
3. Use somente classes dos tokens de `tokens.css`. Texto colorido usa a variante `-texto`.
4. Acrescente o caso em `componentes.test.tsx` e uma linha na tabela acima.
5. Rode `pnpm typecheck`, `pnpm lint` e `pnpm test`.
## Decisões
- **D4, imposição.** Tipos, ESLint nativo e um teste que prova a falha. `eslint-plugin-tailwindcss`
  foi rejeitado: o suporte a Tailwind v4 é incompleto e seria uma dependência a mais.
- **D5, organização.** `ui` para primitivos, `dados` para o domínio. Só há variante quando a
  fatia atual usa mais de um valor. Não há Botão, Select, Badge nem Tabela até alguma tela pedir.
- **D6, acessibilidade.** `eslint-plugin-jsx-a11y` (análise estática), `axe-core` no Vitest sobre
  `/` e `/uf/PB` com `color-contrast` desligado (o jsdom não calcula layout) e um teste de
  contraste WCAG calculado a partir de `tokens.css`. O contraste real e o teclado ficam para o
  axe no Playwright.
- **D7, sem página de amostra.** Uma rota só para mostrar componentes entra no bundle e não tem
  usuário. O catálogo, os testes e a `Legenda` em `/uf/PB` cumprem esse papel.
- **D8, sem comentários.** Imposto por teste, não por convenção.
