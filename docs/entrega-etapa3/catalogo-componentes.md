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
| `Texto` | `ui/texto.tsx` | `tom` padrao, secundario, erro; `tamanho` base, pequeno | Parágrafo comum. `erro` usa `text-abaixo-texto` |
| `LinkTexto` | `ui/link-texto.tsx` | `variante` texto, navegacao (aba com estado `aria-current`), marca (envolve a logo), contorno (pílula, usada em "Metodologia" no rodapé); `tamanho` base, pequeno | Link interno. Usa `createLink` do TanStack Router e mantém o tipo de `to`, `params` e `search` |
| `Card` | `ui/card.tsx` | `espaco` padrao (24 px), compacto (20 px) | Painel branco com borda suave, raio `rounded-painel` e sombra `shadow-painel` |
| `Kpi` | `dados/kpi.tsx` | direção da `variacao`: alta (▲, marca), queda (▼, abaixo-texto), estável (■, neutro) | Rótulo, valor em 36 px (`data-kpi`, tabular), `unidade` opcional, `variacao` opcional (sinal, seta e texto "Alta de" para leitor de tela, além da cor) e detalhe com `.num` |
| `PainelLeitura` | `dados/painel-leitura.tsx` | `variante` texto (parágrafo `.leitura`) e completo (`itens`: texto e limitações visíveis, `visiveis` padrão 2) | Texto dinâmico em Source Serif 4. As duas variantes são `aria-live="polite"`, a região fica no componente. O completo traz o "Por que vejo isto?" |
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
| `GraficoRanking` | `ui/grafico-ranking.tsx` | `cor` neutra, marca ou sinal; `divergente`; `destaque` por item | Barras horizontais ordenadas de uma medida só. Com `divergente` o zero fica no centro, o sinal vai no texto e os rótulos "abaixo/acima" nomeiam a direção. `ausente` desenha hachura e "sem informação"; zero registrado é barra de largura zero com texto próprio. `aoSelecionar` torna a linha clicável e põe um botão por linha na tabela |
| `GraficoSerieAnual` | `ui/grafico-serie-anual.tsx` | `baseZero`; opcionais `fases`, `marco`, `destaque`, `referencia`, `metas` (linhas horizontais com rótulo; a ativa é contínua e as demais tracejadas) | Linha anual com segmentos retos (sem suavização), média por fase, marco exploratório, ano em destaque e série de referência tracejada. Ano sem informação fica hachurado e a linha quebra |
| `GraficoInclinacao` | `ui/grafico-inclinacao.tsx` | `oco` por linha | Inclinação com intervalo de 95% e zero marcado. A classe (sobe, estável, cai) vai em texto e símbolo |
| `Secao` | `ui/secao.tsx` | `comoTitulo` (rótulo vira h2), `subsecao` (rótulo vira h3) e `id` (âncora) | Região rotulada (Evidência, Detalhe) que ordena a narrativa da tela |
| `Fila`, `ListaFila` | `ui/fila.tsx` | nenhuma | Linha de ações e lista de links que quebra linha |
| `PainelInsights` | `dados/painel-insights.tsx` | nenhuma | Carrega a `/insights` no `PainelLeitura` completo |
| `TabelaPares` | `dados/tabela-pares.tsx` | nenhuma | UFs do mesmo grupo de escala com o valor ao lado, linha em foco com `aria-current` |

| `Logo` e `SimboloCanaVis` | `marca/logo.tsx` | `variante` completa, simbolo; `tamanho` pequeno, medio, grande | Marca do produto. O símbolo sozinho tem `role="img"` e nome "CanaVis"; na logo completa ele é `aria-hidden` e o texto "Cana" (verde) + "Vis" (laranja) dá o nome |
| `CabecalhoSite` | `dados/cabecalho-site.tsx` | nenhuma | `<header>` com faixa de gradiente da marca, logo (link ao Panorama), frase de posicionamento (a partir de 1280 px), navegação e, abaixo, a barra de filtros |
| `RodapeSite` | `dados/rodape-site.tsx` | nenhuma | Fontes de dados, data do dado da PAM (`ANO_MAX`), nota sobre as datas de mercado e botão "Metodologia" |
| `Casca` | `ui/casca.tsx` | nenhuma | Layout raiz: link "Ir para o conteúdo", cabeçalho, conteúdo e rodapé em coluna de altura mínima da tela |
| `Faixa` | `ui/faixa.tsx` | nenhuma | Linha na largura do conteúdo para avisos e selo de cenário |
| `CabecalhoPagina` | `ui/cabecalho-pagina.tsx` | nenhuma | Sobretítulo com filete de marca, h1 que afirma o achado e subtítulo com o recorte |
| `Grade` | `ui/grade.tsx` | `colunas` indicadores (2 → 4 a partir de 1024 px), pares (1 → 2 a partir de 1280 px), cenarios (colunas de pelo menos 17 rem, quebram sozinhas), fichas (1 → 2 a partir de 1280 px, altura própria) | Grade de cartões com espaço de 20 px |
| `ControleSegmentado` | `ui/controle-segmentado.tsx` | nenhuma | `radiogroup` rotulado com `input[type=radio]` nativo; setas do teclado trocam a opção. Usado no período |
| `RodapeFonte` | `dados/selo-fonte.tsx` | nenhuma | Lista curta de fontes sob cada gráfico: marca (●, ◆, ▲), nome, estado e data do dado |
As classes globais `.leitura`, `.num`, `.hachura-ausente` e `.hachura-etanol` vêm de
`src/styles/tokens.css` (e `.faixa-marca` e `.cabecalho-sombra` de `src/styles/marca.css`). O teste `src/design-system/componentes.test.tsx` renderiza cada variante
e confere as classes de token.
## O que entra depois, e em qual issue
Nada abaixo existe hoje. Cada item nasce junto com a tela que o usa.
| Componente | Issue |
|---|---|
| Componentes base de gráfico: `Grafico`, `GraficoSerie`, `GraficoBarras` e `TabelaEquivalente` nasceram na #36. Barras divergentes, ranking, série anual por fase e inclinação com intervalo nasceram na #33 (Task 9), sobre eles | #33 |
| Coroplético, slope e múltiplos pequenos, sobre os componentes base | #38 |
| Estados vazio, esqueleto e botão após 8 s | #37, entregue na Task 13 |
## Identidade visual (marca)
Os tokens novos moram em `src/styles/marca.css`, importado depois de `tokens.css`; a lista e o
motivo de cada um estão na seção 11 de `design-system.md`. Contraste dos pares novos:
`src/design-system/contraste-marca.test.ts`. A logo usa só `var(--color-marca)` e
`var(--color-laranja-marca)`, sem hex no código. O favicon é `public/favicon.svg`.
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
