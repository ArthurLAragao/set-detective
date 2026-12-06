# Arquitetura do Set Detective

## Objetivos técnicos

O projeto foi desenhado para funcionar como uma aplicação educacional estática:

- abrir diretamente por `file://`, sem servidor obrigatório;
- funcionar offline, sem CDN, fontes externas ou backend;
- manter o código organizado o suficiente para testes automatizados;
- permitir publicação direta no GitHub Pages, sem etapa de build;
- preservar uma única página e uma experiência de partida contínua.

Por isso, a aplicação usa **HTML, CSS e JavaScript puros**, com módulos UMD carregados por tags `<script defer>` na ordem definida em `index.html`.

## Camadas

```text
index.html
   │
   ├── style.css
   │      └── @import css/base.css, screens.css, game.css, results.css, motion.css, responsive.css
   │
   └── js/core, data, state, services
          └── js/ui
                 └── js/app.js
```

### Núcleo (`js/core`)

Funções puras e regras independentes do DOM:

| Módulo | Responsabilidade |
| --- | --- |
| `math.js` | Universo, regiões, totais, validação numérica, pontuação e duração do desafio |
| `time.js` | Formatação de cronômetro e duração |
| `challenge.js` | Geração determinística de cinco desafios com contextos e perguntas |
| `feedback.js` | Diagnóstico das respostas e mensagens educativas por categoria |
| `scoring.js` | Precisão, melhor missão e resumo final |

O módulo `math.js` concentra as constantes `SCORE` e `TIMING`. As regiões de pares (`ab`, `ac`, `bc`) representam apenas quem está naquele par, **sem** a interseção tripla. A função `derive` calcula os totais exibidos nas pistas a partir das regiões disjuntas.

### Conteúdo (`js/data/content.js`)

Define:

- as três missões e seus gabaritos;
- os contextos usados na geração dos cinco desafios;
- os nove cartões da tela de teoria.

O conteúdo não conhece o estado da partida. Os desafios recebem os contextos como parâmetro, o que permite testar a geração com uma semente previsível.

### Estado (`js/state/session.js`)

`createSession` mantém o estado da partida:

```text
inativa
  └── begin()
        └── missão 1 → missão 2 → missão 3
                                  └── desafio 1 → ... → desafio 5
                                                          └── finished
```

O estado inclui índice da missão, índice do desafio, tentativas, acertos, erros, dicas, pontuação, caso resolvido e listas de missões/desafios concluídos. As transições são explícitas:

- `recordMissionAttempt` aplica o diagnóstico e calcula a pontuação;
- `revealHint` incrementa o contador de dicas;
- `recordChallengeAttempt` encerra a questão com uma tentativa válida;
- `recordChallengeTimeout` encerra a questão sem pontos;
- `advance` passa para a próxima missão, gera os cinco desafios ou finaliza a partida.

### Relógio (`js/services/clock.js`)

O relógio usa `Date.now()` como fonte de verdade, não a soma de intervalos:

- missões usam modo crescente, sem limite;
- desafios usam modo decrescente com duração de 60 s ou 90 s;
- `pause` consolida o tempo decorrido/restante;
- `refresh` corrige o prazo quando a aba volta ao primeiro plano;
- o intervalo de 200 ms apenas atualiza a interface quando o segundo ou o estado visual mudam.

Isso evita deriva por atraso de `setInterval` e permite que os testes usem um relógio controlado. O aviso de 10 segundos é emitido uma única vez por questão.

### Interface (`js/ui`)

| Módulo | Responsabilidade |
| --- | --- |
| `dom.js` | Seletores, escape de HTML, formatação, cópia de valores e gerenciamento de foco |
| `dialogs.js` | Abertura e fechamento dos diálogos nativos, com callbacks de pausa |
| `motion.js` | Aprimoramentos de movimento: revelação na rolagem, inclinação do quadro, contagem animada e reinício de animações; desativado com movimento reduzido |
| `render.js` | Telas, diagrama, campos, dicas, feedback, cronômetro e resultados |

A interface não calcula regras de negócio. Ela recebe problemas, diagnósticos e resumos já processados.

### Orquestração (`js/app.js`)

`app.js` é a única camada que conecta estado, relógio, renderização e eventos do navegador. Responsabilidades:

- iniciar e reiniciar a sessão;
- trocar de tela e controlar o foco;
- abrir ajuda e dicas, pausando o relógio;
- sincronizar campos do diagrama e do painel;
- verificar missões e desafios;
- tratar timeout de desafio;
- avançar casos e montar os resultados;
- reagir a `visibilitychange`, `pagehide` e `pageshow`.

## Fluxo de uma verificação

```text
submit
  └── verify()
        ├── challenge + tempo esgotado → handleTimeout()
        ├── missão → verifyMission()
        │     ├── inválido → destaca campos, sem desconto
        │     ├── correto → pontua, bloqueia, explica e move o foco
        │     └── incorreto → desconta, destaca e orienta a revisão
        └── desafio → verifyChallenge()
              ├── inválido → destaca campo, sem encerrar a questão
              └── válido → registra tentativa, pontua e explica
```

Após uma verificação válida, `#next-button` é habilitado. Em missões, ele prepara o próximo caso; após o quinto desafio, monta o relatório e mostra a tela de resultados.

## Geração dos desafios

`makeChallenge` sorteia:

1. um contexto de `CONTEXTS`;
2. a quantidade de conjuntos (2 ou 3);
3. as regiões disjuntas dentro do intervalo permitido;
4. uma das perguntas disponíveis.

Em seguida, `derive` calcula universo, totais e respostas. A fonte de aleatoriedade é injetável:

```js
const challenge = SD.challenge.makeChallenge(0, () => 0.42, SD.data.CONTEXTS);
```

Nos testes E2E, o `Math.random` da página é substituído por um gerador congruente linear com semente fixa. O mesmo gerador é usado em Node para conhecer antecipadamente os desafios exibidos, o que permite testar o fluxo completo sem acessar o estado interno do jogo.

## CSS em camadas

`style.css` é apenas a entrada:

```css
@import url("css/base.css");
@import url("css/screens.css");
@import url("css/game.css");
@import url("css/results.css");
@import url("css/motion.css");
@import url("css/responsive.css");
```

- `base.css`: tokens, tipografia, botões, foco, acessibilidade e utilitários;
- `screens.css`: início, instruções e teoria;
- `game.css`: diagrama, respostas, dicas, feedback e relógio;
- `results.css`: relatório final;
- `motion.css`: cena de abertura em três tempos, microinterações, regiões que acendem no diagrama, carimbos e keyframes. Todas as animações ficam dentro de `prefers-reduced-motion: no-preference`;
- `responsive.css`: adaptações de layout, alvos de toque e movimento reduzido.

Os ajustes responsivos usam os breakpoints de 1600, 1150, 760, 480 e 390 px. O layout é verificado em 320, 390 e 760 px, sem rolagem horizontal.

## Acessibilidade

- O `index.html` começa com um link de salto para `#main`.
- Títulos de tela recebem `tabindex="-1"` e foco após a navegação.
- A explicação recebe foco depois de acerto, erro ou timeout.
- Diálogos usam `<dialog>` nativo e devolvem o foco ao gatilho.
- Feedback e aviso de tempo usam regiões `aria-live`.
- Há estilos para `prefers-reduced-motion` e `forced-colors`.
- Um bloco `<noscript>` informa a dependência de JavaScript.
- Campos mantêm rótulos, `aria-invalid` e ajuda contextual.

A cobertura automatizada usa `@axe-core/playwright` com as tags WCAG 2 A/AA. O escopo e as limitações estão em [VALIDACAO.md](VALIDACAO.md).

## Persistência e privacidade

Não há `localStorage`, cookies, requisições de analytics ou backend. Todo o estado vive na memória da página. Recarregar ou fechar a aba perde a partida em andamento.

## Testabilidade

- Módulos UMD podem ser carregados por `require` nos testes Node.
- O gerador de desafios aceita RNG e contextos injetáveis.
- O relógio aceita `now`, timers e callbacks injetáveis.
- A sessão pode ser criada com missões/contextos controlados.
- Os testes E2E usam o servidor estático de `tests/server.cjs` e também validam `file://`.
- A semente fixa `682` torna o desafio previsível para os testes de timer, layout e fluxo completo.

## Como estender

### Nova missão

1. Adicione o objeto em `MISSIONS`, com regiões, totais, rótulos, dicas e gabarito coerentes.
2. Atualize os testes que verificam a quantidade e os gabaritos das missões.
3. Ajuste a expectativa de pontuação máxima, se a quantidade de missões mudar.
4. Rode `npm run check` e `npm run test:e2e`.

### Novo contexto de desafio

1. Adicione o objeto em `CONTEXTS` com dois ou três conjuntos.
2. Rode os testes de geração (`tests/core.test.cjs`).
3. Se o contexto tiver particularidades visuais, confira o layout em 320 px.

### Nova tela

1. Adicione uma `<section class="screen">` com `aria-labelledby`.
2. Inclua o título como `h1` para receber foco.
3. Registre a navegação em `showScreen`/`data-action`.
4. Adicione cobertura E2E e uma varredura axe.

## Decisões e limitações

- **Sem build:** prioriza simplicidade de entrega e uso em sala, mas exige manter a ordem dos scripts e a compatibilidade UMD.
- **Sem persistência:** evita dados pessoais e complexidade, mas o progresso não sobrevive a recarregamentos.
- **Acessibilidade automatizada:** axe-core encontra violações estruturais comuns, não substitui testes com leitores de tela.
- **Navegador de teste:** o CI executa Chromium; outros navegadores devem ser conferidos manualmente.
