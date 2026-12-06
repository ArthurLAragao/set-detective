# Relatório final — Set Detective: The Missing Count

**Versão:** 2.0.0  
**Data:** 05/12/2026  
**Repositório:** https://github.com/ArthurLAragao/set-detective  
**Jogo publicado:** https://arthurlaragao.github.io/set-detective/

## 1. Identificação do projeto

O **Set Detective: The Missing Count** é um jogo educativo de navegador para estudantes do ensino médio. A proposta é transformar o estudo de cardinalidade, diagramas de Venn e inclusão-exclusão em uma investigação: o estudante interpreta pistas, distribui pessoas entre regiões de conjuntos e precisa responder sem contar ninguém duas vezes.

O projeto é uma aplicação estática de página única, escrita com HTML, CSS e JavaScript puros, sem backend, cadastro, analytics ou dependências de produção. Pode ser aberto diretamente por `file://`, usado offline e publicado em qualquer hospedagem estática.

**Equipe:**

- Samuel Barbosa Mendes Passos
- Luan Bruno Lopes Pontes
- Francisco Chagas de Souza Santos Filho
- Antonio Juliao Martins Neto
- João Pedro Silva Peixoto

## 2. Contexto e problema educacional

Problemas de conjuntos costumam gerar erros recorrentes:

- somar os conjuntos e contar a interseção duas vezes;
- preencher as regiões de pares com quem também pertence à interseção tripla;
- confundir “apenas A” com “A”;
- calcular “nenhum” sem descontar a união do universo;
- decorar a fórmula sem compreender por que ela funciona.

Uma lista de exercícios corrige o resultado, mas raramente mostra **onde** o raciocínio falhou. O jogo foi criado para dar feedback imediato por categoria de erro, permitir tentativa antes da explicação e usar o diagrama como representação visual da contagem.

## 3. Objetivos e requisitos

### Objetivo geral

Oferecer uma experiência curta, autônoma e visualmente envolvente para praticar inclusão-exclusão com dois e três conjuntos.

### Objetivos específicos

- apresentar três missões guiadas com contextos próximos ao cotidiano;
- validar todas as regiões antes de liberar o avanço;
- explicar o erro sem entregar imediatamente o gabarito;
- oferecer dicas progressivas com custo transparente;
- aplicar o conteúdo em cinco questões finais com limite de tempo;
- registrar pontuação, precisão e melhor missão;
- funcionar em desktop, tablet e celular;
- permitir uso por teclado e tecnologias assistivas;
- manter o jogo offline e sem coleta de dados.

### Requisitos não funcionais

- HTML, CSS e JavaScript puros;
- execução por `file://` e em servidor estático;
- nenhuma fonte, imagem ou biblioteca externa em produção;
- compatibilidade com GitHub Pages;
- testes reproduzíveis de lógica e de navegador;
- documentação técnica e educacional.

## 4. Fundamentação matemática

### Dois conjuntos

A união é calculada pela inclusão-exclusão:

```text
n(A ∪ B) = n(A) + n(B) − n(A ∩ B)
```

A interseção aparece na contagem de A e de B; por isso é subtraída uma vez. As regiões exclusivas são:

```text
Somente A = n(A) − n(A ∩ B)
Somente B = n(B) − n(A ∩ B)
Nenhum    = n(U) − n(A ∪ B)
```

### Três conjuntos

```text
n(A ∪ B ∪ C) = n(A) + n(B) + n(C)
              − n(A ∩ B) − n(A ∩ C) − n(B ∩ C)
              + n(A ∩ B ∩ C)
```

A região central é somada três vezes e subtraída três vezes; a interseção tripla é somada novamente para que cada elemento conte uma única vez. As regiões de pares exibidas no jogo excluem a interseção tripla:

```text
Somente A e B = n(A ∩ B) − n(A ∩ B ∩ C)
```

### Geração dos desafios

O gerador cria regiões disjuntas não negativas e deriva delas:

- o universo;
- os totais de cada conjunto;
- os totais de cada par;
- a interseção tripla;
- a união;
- a quantidade fora dos conjuntos.

Assim, todas as pistas são consistentes por construção. Os desafios podem ser gerados com uma semente fixa para testes.

## 5. Solução e experiência

### Telas

1. **Início:** apresenta o caso, a equipe e o botão de jogar.
2. **Como Jogar:** explica símbolos, preenchimento, pontuação, dicas e tempo.
3. **Teoria:** nove cartões com definições e exemplos.
4. **Jogo:** história, pistas, diagrama sincronizado, painel de respostas, dicas, feedback e relógio.
5. **Resultados:** pontuação, precisão, melhor missão, detalhamento e reinício.

### Missões

| Missão | Universo | Contexto |
| --- | --- | --- |
| Clube Escolar | 40 | Esportes e estudantes que praticam ambos |
| Redes Sociais | 100 | Instagram, TikTok e quem não usa nenhuma |
| Festa de Lançamento | 200 | Preferências por jogos, filmes e música |

Nas missões, o estudante preenche todas as regiões e a união. O tempo é registrado, mas não limita a tentativa.

### Desafio final

São cinco questões geradas no momento da partida. Cada uma tem dois ou três conjuntos e uma pergunta final sorteada entre união, nenhum, apenas A, exatamente uma opção e par exclusivo. O diagrama funciona como rascunho opcional; somente a resposta final vale pontos.

- dois conjuntos: **60 segundos**;
- três conjuntos: **90 segundos**;
- uma tentativa válida por questão;
- dicas gratuitas;
- aviso visual e falado aos 10 segundos;
- resposta e explicação após acerto, erro ou timeout.

### Pontuação

| Componente | Valor |
| --- | --- |
| Missão | 300 pontos, menos 30 por erro e 20 por dica nova, com piso de 100 |
| Desafio | 100 pontos por acerto |
| Máximo | 1.400 pontos |

A precisão considera acertos sobre tentativas válidas, incluindo tempos esgotados. Em caso de empate na melhor missão, vence a de menor tempo.

### Feedback e dicas

- Campos vazios ou malformados bloqueiam a verificação sem descontar pontos.
- Erros são classificados por região, com orientação pedagógica.
- O gabarito não aparece no feedback de erro.
- Cada dica nova é confirmada com o valor antes e depois do desconto.
- Dicas já reveladas podem ser relidas sem custo.
- Após o acerto, a explicação mostra a solução e o cálculo.

## 6. Arquitetura e decisões técnicas

### Organização

O código foi separado em camadas:

- `js/core`: matemática, tempo, desafios, feedback e pontuação;
- `js/data`: missões, contextos e teoria;
- `js/state`: estado e transições da sessão;
- `js/services`: relógio baseado em timestamps;
- `js/ui`: DOM, diálogos e renderização;
- `js/app.js`: orquestração e eventos.

Os módulos usam UMD, o que permite carregá-los por `<script>` no navegador e por `require` nos testes Node. Não há bundler.

### Estado e relógio

A sessão controla a passagem de missão para desafio e o encerramento da partida. O relógio usa `Date.now()` como fonte de verdade, evitando deriva de `setInterval`. A pausa ocorre em ajuda, dicas e troca de tela; ao voltar, o tempo é recalculado. Se a aba ficar em segundo plano, o prazo é corrigido na volta.

### CSS

O CSS foi dividido em `base`, `screens`, `game`, `results` e `responsive`. A entrada `style.css` apenas importa as camadas. Foram tratados breakpoints para desktop, tablet e celular, alvos de toque de 44 px, movimento reduzido e alto contraste.

### Decisões

- **Sem build:** reduz barreiras de uso e publicação.
- **Sem persistência:** elimina dados pessoais e complexidade de armazenamento.
- **Layout nativo:** inputs e `<dialog>` preservam comportamento de teclado e tecnologias assistivas.
- **Aleatoriedade injetável:** permite reproduzir desafios em testes.

## 7. Qualidade e resultados de validação

### Testes automatizados

| Suíte | Resultado |
| --- | --- |
| ESLint | Aprovado |
| Prettier | Aprovado |
| Testes Node | 17 aprovados |
| Testes E2E | 16 aprovados |
| axe-core WCAG A/AA | Zero violações nas telas e diálogos avaliados |

Os testes Node cobrem matemática, geração de 10.000 desafios, validação, feedback, sessão, dicas, pontuação, relógio e máximo de 1.400 pontos.

Os testes E2E cobrem carga por servidor e `file://`, fluxo completo com três missões e cinco desafios, resultado com 1.400 pontos, reinício, teclado, timer de 60/90 segundos, timeout, layout em 320/390/760 px e foco/acessibilidade.

### Verificações manuais

- Aviso de JavaScript desativado visível.
- Tela inicial em `forced-colors` sem rolagem horizontal em 390 px.
- Inspeção visual das telas e do diagrama de três conjuntos em desktop e celular.
- Nenhum erro de página observado no fluxo automatizado.

### Limitações da validação

A automação roda em Chromium e emula viewport. Não cobre todos os navegadores, aparelhos físicos, leitores de tela ou uma auditoria completa de acessibilidade. O conteúdo pedagógico não foi validado por especialistas externos.

## 8. Acessibilidade, privacidade e responsabilidade

### Acessibilidade

- Link de salto para o conteúdo principal.
- Foco visível e foco programático em títulos e explicações.
- Diálogos nativos com `Esc` e retorno de foco.
- `aria-live` para feedback e aviso de tempo.
- Navegação por teclado no fluxo principal.
- Preferência de movimento reduzido respeitada.
- Suporte a `forced-colors`.
- Alvos de toque de pelo menos 44 px nos layouts móveis.
- Texto alternativo nos elementos informativos e rótulos nos campos.

### Privacidade

Não há login, banco de dados, cookies, `localStorage`, analytics ou requisição a serviços externos. O progresso existe apenas na memória da página. Recarregar ou fechar a aba reinicia a partida. Os registros de acesso da hospedagem seguem o funcionamento do GitHub Pages.

### Responsabilidade educacional

O jogo não substitui a aula nem a mediação docente. Ele foi desenhado como prática guiada, com explicações e feedback imediato. O professor pode usar as três missões como atividade diagnóstica e o desafio como verificação formativa.

## 9. Limitações e trabalhos futuros

### Limitações atuais

- progresso não é salvo entre recarregamentos;
- desafio gerado apenas com dois ou três conjuntos;
- cinco tipos de pergunta no desafio;
- interface disponível somente em português;
- testes automatizados concentrados em Chromium;
- ausência de auditoria com leitores de tela reais;
- ausência de painel para professor acompanhar resultados.

### Próximos passos possíveis

- teste manual com NVDA, JAWS e VoiceOver;
- matriz de navegadores e dispositivos físicos;
- modo sala de aula com código de partida e resultados agregados, sem dados pessoais;
- mais tipos de pergunta e contextos;
- exportação local de relatório em PDF;
- banco de itens com dificuldade progressiva;
- validação pedagógica com professores de matemática;
- internacionalização.

Qualquer evolução deve preservar as restrições atuais: funcionamento offline, ausência de build, acessibilidade e privacidade por padrão.

## 10. Conclusão

O projeto entregou uma experiência completa de investigação matemática, com três missões, desafio cronometrado, relatório e suporte a diferentes tamanhos de tela. A separação em módulos permitiu testar matemática, estado, relógio, interface e acessibilidade sem abrir mão da simplicidade de uma aplicação estática.

Os resultados principais são:

- 17 testes de lógica e 16 testes de navegador aprovados;
- fluxo completo validado até os 1.400 pontos e o reinício;
- layout sem rolagem horizontal em 320, 390 e 760 px;
- navegação por teclado e foco gerenciado;
- zero violações axe-core A/AA no escopo testado;
- operação offline e por `file://`;
- nenhuma coleta de dados pessoais.

O Set Detective cumpre o objetivo de tornar a inclusão-exclusão visível, prática e corrigível, mantendo o código aberto, leve e publicável como site estático.
