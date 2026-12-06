# Validação do projeto

Verificações realizadas em 05/12/2026, na versão 2.0.0.

## Comandos

Requisitos: Node.js 20 ou superior.

```bash
npm ci
npm run check
npm run test:e2e
```

- `npm run check`: ESLint, Prettier e 17 testes Node.
- `npm run test:e2e`: 16 testes de navegador em Chromium com Playwright e axe-core.
- `npm run serve`: servidor estático em `http://127.0.0.1:4173`.

## Lógica e regras

- Gabaritos das três missões conferidos.
- 10.000 desafios aleatórios verificados com semente reproduzível.
- Casos de dois e três conjuntos: união, nenhum, apenas A, exatamente uma opção e par exclusivo.
- Fórmulas inversas de inclusão-exclusão e coerência entre regiões, totais e universo.
- Entradas vazias, não numéricas e fora do universo rejeitadas sem encerrar a questão.
- Pontuação de missão com descontos de erro e dica, piso de 100 e máximo de 1.400.
- Sessão conduzida até as cinco questões do desafio e o relatório final.
- Dicas liberadas progressivamente e sem cobrança repetida.
- Ações bloqueadas depois de resolver o caso.
- Relógio crescente e decrescente, pausa, retomada e correção por timestamp.

## Fluxo no navegador

- Carga pelo servidor local e diretamente por `file://`.
- Telas de início, Como Jogar e Teoria, com retorno ao jogo.
- Preenchimento sincronizado entre o diagrama e o painel.
- Bloqueio de campos vazios e destaque de campos inválidos.
- Feedback educativo em caso de erro, sem revelar o gabarito.
- Dicas com confirmação de custo, releitura gratuita e atualização do valor do caso.
- Fluxo completo: três missões, cinco desafios, relatório com 1.400 pontos e reinício.
- Navegação por teclado no início, nas dicas, na verificação e no avanço.
- Foco em títulos de tela, na explicação e no retorno após fechar diálogos.
- Timer de desafio com 90 s para três conjuntos, 60 s para dois, aviso aos 10 s e timeout.
- Pausa do relógio ao abrir ajuda/dicas e ao trocar de tela.
- Captura de erros de página durante o fluxo principal: nenhuma ocorrência.

## Layout e acessibilidade

O layout foi verificado automaticamente em larguras de **320, 390 e 760 px**, sem rolagem horizontal. Também foram checados alvos de toque com pelo menos 44 px nos layouts móveis.

A varredura axe-core cobre as telas de início, instruções, teoria, jogo, ajuda, dica e resultados, com as regras WCAG 2 A/AA. As verificações encontraram **zero violações**.

A tela inicial foi conferida com `prefers-reduced-motion` e `forced-colors`; o aviso de JavaScript desativado foi validado manualmente. A captura em `docs/preview.png` corresponde à interface real.

## Limitações

Os testes usam navegador e emulação de viewport. Não representam:

- teste em aparelhos físicos;
- cobertura de todos os navegadores e sistemas operacionais;
- auditoria completa com leitores de tela;
- validação de conteúdo pedagógico por especialistas externos.

O axe-core automatiza apenas parte dos critérios WCAG. Testes manuais de leitura de tela, zoom, contraste real e navegação por toque continuam recomendados antes de uma adoção em larga escala.

O jogo não possui backend nem persistência. Nenhum dado pessoal de partida é coletado ou armazenado pelo código da aplicação.
