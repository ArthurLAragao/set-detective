# Changelog

Todas as mudanças relevantes do Set Detective são registradas neste arquivo.

## [2.0.0] — 2026-12-05

### Adicionado

- Desafio final com cinco problemas gerados, pergunta sorteada e dicas gratuitas.
- Cronômetro adaptativo: 60 segundos para dois conjuntos e 90 segundos para três.
- Aviso visual e acessível aos 10 segundos e encerramento por tempo esgotado.
- Confirmação de custo antes de revelar dicas, com releitura gratuita.
- Feedback educativo por categoria de região, sem revelar o gabarito.
- Validação de campos vazios ou malformados sem desconto de pontos.
- Relatório final com pontuação, precisão, melhor missão e mensagem personalizada.
- Link de salto, banner sem JavaScript, suporte a alto contraste e movimento reduzido.
- Testes E2E de fluxo completo, teclado, timer, responsividade e acessibilidade com axe-core.
- Documentação de arquitetura, validação e relatório final.

### Alterado

- Código reorganizado em módulos UMD de núcleo, dados, estado, serviços e interface.
- CSS dividido em camadas: base, telas, jogo, resultados e responsivo.
- Layout revisado para 320, 390 e 760 px, com alvos de toque de 44 px.
- Regras de foco movidas para títulos de tela e explicações após cada verificação.
- Relógio baseado em timestamps, com pausa em ajuda, dicas e troca de tela.
- Desafio de três conjuntos passou de 60 para 90 segundos.
- Documentação atualizada para a estrutura modular e os comandos npm.

### Corrigido

- Overflow horizontal em telas pequenas.
- Foco perdido após diálogos e verificações.
- Contagem do relógio em abas em segundo plano.
- Inconsistências entre pistas, totais e respostas nos desafios gerados.

### Qualidade

- 17 testes Node aprovados.
- 16 testes E2E aprovados em Chromium.
- Lint, formatação e axe-core aprovados.
- Workflow de CI com lint, Prettier, testes de lógica e testes de navegador.
