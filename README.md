# Set Detective: The Missing Count

**Investigue, conte sem repetir e resolva os mistérios dos conjuntos.**

Jogo educativo para estudantes do ensino médio sobre **cardinalidade**, **diagramas de Venn** e **princípio da inclusão-exclusão**. O estudante interpreta pistas, preenche as regiões dos conjuntos e resolve uma pergunta final sem contar ninguém duas vezes.

[Site publicado](https://arthurlaragao.github.io/set-detective/) · [Como executar](#como-executar) · [Testes](#desenvolvimento-e-testes) · [Arquitetura](docs/ARQUITETURA.md) · [Relatório](docs/RELATORIO.md)

![Tela inicial do Set Detective, com identidade visual de investigação, diagrama de Venn e botão Jogar.](docs/preview.png)

## Visão geral

O jogo é uma aplicação estática de página única, escrita com **HTML, CSS e JavaScript puros**. Não há frameworks, ferramentas de build, fontes externas, backend ou dependências necessárias para jogar. Basta abrir `index.html` ou publicar a pasta em qualquer servidor estático.

O conteúdo e os feedbacks estão em português brasileiro. A partida combina:

- **três missões guiadas** com contexto, pistas, diagrama interativo e explicação;
- **cinco casos finais aleatórios** com dois ou três conjuntos e limite de tempo;
- **relatório final** com pontuação, precisão, melhor missão e mensagem personalizada.

## Funcionalidades

- **Início:** apresenta a investigação, as regras e a equipe.
- **Como Jogar:** instruções de preenchimento, leitura dos símbolos e regras de pontuação.
- **Teoria:** nove cartões sobre conjunto, universo, cardinalidade, união, interseção, diferença, complementar, diagrama de Venn e inclusão-exclusão.
- **Missões:** campos numéricos sincronizados entre o diagrama e o painel de respostas.
- **Validação:** campos vazios ou malformados bloqueiam a verificação sem descontar pontos.
- **Dicas progressivas:** cada dica nova é confirmada antes do desconto; dicas já liberadas podem ser relidas sem custo.
- **Feedback educativo:** o erro é explicado pela categoria da região, sem revelar o gabarito.
- **Desafio final:** cinco questões com uma tentativa válida por questão e limite de **60 s** para dois conjuntos ou **90 s** para três conjuntos.
- **Cronômetro:** conta o tempo das missões e a contagem regressiva do desafio, com aviso visual e falado aos 10 segundos.
- **Relatório:** pontuação, acertos, precisão, melhor missão e reinício completo.

## Como jogar

1. Leia a história e as pistas confirmadas.
2. Identifique o universo, as interseções e as regiões exclusivas de cada conjunto.
3. Preencha os números diretamente nas regiões do diagrama ou no painel de respostas. Os campos ficam sincronizados.
4. Clique em **Verificar**. Regiões incorretas são destacadas e o feedback indica a categoria do erro.
5. Use **Dica** quando precisar. O custo é mostrado antes da confirmação.
6. Depois do acerto, leia a explicação e avance para a próxima missão.
7. No desafio final, use o diagrama como rascunho opcional e responda à pergunta antes do tempo acabar.

> **Pista importante:** nos problemas com três conjuntos, as interseções dos pares incluem quem pertence aos três. Para preencher a região de apenas um par, desconte a interseção tripla.

## Missões

| Missão | Universo | Investigação | Conceitos principais |
| --- | --- | --- | --- |
| **Clube Escolar** | 40 estudantes | Futebol, basquete, ambos e nenhum | Interseção, regiões exclusivas e união de dois conjuntos |
| **Redes Sociais** | 100 estudantes | Instagram, TikTok, ambas e nenhuma | Inclusão-exclusão e complemento da união |
| **Festa de Lançamento** | 200 convidados | Jogos, filmes e música | Três conjuntos, pares exclusivos e interseção tripla |
| **Desafio final** | Gerado a cada questão | Cinco casos com pistas consistentes | Aplicação dos conceitos com limite de tempo |

Os desafios são gerados a partir de regiões disjuntas não negativas. Os totais dos conjuntos, as interseções e o universo são derivados dessas regiões, o que mantém as pistas e as respostas coerentes.

## Matemática do jogo

### Dois conjuntos

```text
n(A ∪ B) = n(A) + n(B) − n(A ∩ B)
```

Ao somar A e B, quem pertence aos dois aparece duas vezes. Subtraímos uma ocorrência da interseção.

### Três conjuntos

```text
n(A ∪ B ∪ C) = n(A) + n(B) + n(C)
              − n(A ∩ B) − n(A ∩ C) − n(B ∩ C)
              + n(A ∩ B ∩ C)
```

Os elementos da região central são somados três vezes e subtraídos três vezes. A interseção tripla é somada no final para que cada elemento conte uma única vez.

### Fora dos conjuntos

```text
Nenhum = n(U) − n(A ∪ B)
```

Para três conjuntos, usamos `n(U) − n(A ∪ B ∪ C)`. O universo `U` é o grupo inteiro considerado no problema.

## Pontuação e tempo

| Regra | Comportamento |
| --- | --- |
| Missão resolvida | Começa valendo **300 pontos** |
| Verificação incorreta nas missões | Desconto de **30 pontos** no valor da missão |
| Dica nova nas missões | Desconto de **20 pontos** no valor da missão |
| Pontuação mínima por missão resolvida | **100 pontos** |
| Acerto no desafio final | **100 pontos** por questão; dicas são gratuitas |
| Limite do desafio | **60 s** para dois conjuntos e **90 s** para três conjuntos |
| Aviso de tempo | Aos **10 s**, com destaque visual e anúncio acessível |
| Tempo esgotado | Encerra a questão sem pontos e mostra a explicação |
| Pontuação máxima da partida | **1.400 pontos** |

Nas missões, o relógio registra o tempo sem impor limite. No desafio, abrir ajuda, dicas, teoria ou instruções pausa o relógio; ao voltar ao caso, a contagem continua. Deixar a aba em segundo plano não pausa o tempo, e o relógio se corrige quando a aba volta a ficar visível.

A **precisão** é o número de verificações corretas dividido pelo total de verificações, incluindo os tempos esgotados. A **melhor missão** é a de maior pontuação; em caso de empate, vence a de menor tempo.

## Acessibilidade

- Link de salto para o conteúdo principal e foco visível.
- Foco movido para o título da tela ao navegar e para a explicação após cada verificação.
- Diálogos nativos com fechamento por `Esc` e retorno de foco ao gatilho.
- Mensagens de status e avisos de tempo anunciados com `aria-live`.
- Navegação por teclado no início, nas missões, nas dicas e no desafio.
- Respeito à preferência de **movimento reduzido**: sem animações, com todo o conteúdo visível desde o início.
- Ao focar um campo, a região correspondente acende no diagrama de Venn (também com movimento reduzido).
- Suporte a **alto contraste** (`forced-colors`) e aviso quando o JavaScript está desativado.
- Controles de toque com alvo mínimo de **44 px** nos layouts móveis.
- Layout verificado em larguras de **320, 390 e 760 px**, sem rolagem horizontal.

As telas e os diálogos principais são verificados com **axe-core** nas regras WCAG 2 A/AA. A automação não substitui uma auditoria completa com leitores de tela ou testes em dispositivos físicos; os limites estão descritos em [docs/VALIDACAO.md](docs/VALIDACAO.md).

## Privacidade e funcionamento offline

O jogo não tem login, banco de dados, analytics ou coleta de dados pelo código da aplicação. O progresso fica apenas na memória da página: recarregar ou fechar a aba reinicia a partida.

Depois de baixados, os arquivos funcionam sem internet, inclusive por `file://`. Os registros de acesso da hospedagem seguem o funcionamento do GitHub Pages.

## Como executar

### Pelo navegador

Abra o jogo publicado no [GitHub Pages](https://arthurlaragao.github.io/set-detective/) ou baixe o repositório e abra `index.html`. Não é necessário criar conta nem instalar pacotes. Mantenha a estrutura de pastas (`css/` e `js/`) ao lado de `index.html`.

### Com servidor local

Se já tiver Python instalado:

```bash
python -m http.server 8000 --bind 127.0.0.1
```

Depois, abra [http://127.0.0.1:8000](http://127.0.0.1:8000). Em sala de aula, **F11** ativa a tela cheia na maioria dos navegadores.

### Para desenvolver

Requisitos: **Node.js 20 ou superior**.

```bash
npm ci
npm run serve
```

O servidor de desenvolvimento usa `http://127.0.0.1:4173`.

## Estrutura dos arquivos

```text
set-detective/
├── index.html                  # Telas, diálogos e estrutura semântica
├── style.css                   # Entrada que importa as camadas de CSS
├── css/
│   ├── base.css                # Tokens, tipografia, foco, alto contraste e utilitários
│   ├── screens.css             # Início, instruções e teoria
│   ├── game.css                # Diagrama, campos, dicas, feedback e relógio
│   ├── results.css             # Relatório final
│   ├── motion.css              # Coreografia de animações e microinterações
│   └── responsive.css          # Ajustes por largura e movimento reduzido
├── js/
│   ├── core/                   # Matemática, tempo, desafios, feedback e pontuação
│   ├── data/content.js         # Missões, contextos e teoria
│   ├── state/session.js        # Estado da partida e transições
│   ├── services/clock.js       # Relógio baseado em timestamps
│   ├── ui/dom.js               # Utilitários DOM e foco
│   ├── ui/dialogs.js           # Controle dos diálogos nativos
│   ├── ui/motion.js            # Revelação na rolagem, inclinação do quadro e contadores
│   ├── ui/render.js            # Renderização das telas
│   └── app.js                  # Orquestração e eventos
├── docs/
│   ├── preview.png             # Captura real da interface
│   ├── ARQUITETURA.md          # Visão técnica e fluxo de dados
│   ├── VALIDACAO.md            # Escopo e resultados das verificações
│   └── RELATORIO.md            # Relatório final do projeto
├── tests/
│   ├── core.test.cjs           # Cálculos e contratos dos módulos
│   ├── game.test.cjs           # Sessão, pontuação e fluxo de jogo
│   ├── server.cjs              # Servidor estático para desenvolvimento e E2E
│   └── e2e/                    # Playwright: fluxo, teclado, layout, timer e acessibilidade
├── .github/workflows/checks.yml
├── playwright.config.cjs
├── eslint.config.mjs
├── package.json
└── README.md
```

## Desenvolvimento e testes

```bash
npm ci
npm run check        # lint, formatação e 17 testes Node
npm run test:e2e     # 16 testes de navegador com Playwright e axe
```

`npm run check` executa ESLint, Prettier e os testes de lógica. A suíte E2E cobre:

- carga pelo servidor local e por `file://`;
- fluxo completo das três missões, cinco desafios, resultados e reinício;
- navegação por teclado, foco em títulos e retorno de foco após diálogos;
- cronômetro de 60 s e 90 s, aviso aos 10 s e tempo esgotado;
- layout em 320, 390 e 760 px, sem rolagem horizontal;
- varredura automática de acessibilidade WCAG A/AA com axe-core.

O workflow `.github/workflows/checks.yml` repete lint, formatação, testes de lógica e testes de navegador em pushes para `main` e `develop` e em pull requests.

## Publicação

A aplicação é estática e não possui etapa de build. A publicação no GitHub Pages usa a branch **`main`** e a pasta **`/ (root)`** como origem. O fluxo de entrega é: validar em `develop`, mesclar a release em `main` e aguardar a atualização automática do Pages.

Também é possível publicar a pasta em qualquer hospedagem estática, desde que os caminhos relativos entre `index.html`, `css/` e `js/` sejam preservados.

## Documentação

- [Arquitetura](docs/ARQUITETURA.md): módulos, estado, relógio e decisões técnicas.
- [Validação](docs/VALIDACAO.md): comandos, cobertura e limites dos testes.
- [Relatório final](docs/RELATORIO.md): objetivos, resultados, acessibilidade e conclusão.
- [Changelog](CHANGELOG.md): mudanças da versão 2.0.0.

## Equipe

- Samuel Barbosa Mendes Passos
- Luan Bruno Lopes Pontes
- Francisco Chagas de Souza Santos Filho
- Antonio Juliao Martins Neto
- João Pedro Silva Peixoto

---

**Cada elemento tem seu lugar. Cada pessoa conta uma vez só.**
