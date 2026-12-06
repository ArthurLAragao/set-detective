/**
 * Fonte única do conteúdo educacional: missões, teoria e contextos do desafio.
 * Ao alterar uma solução, revise também as pistas, os rótulos, as dicas e a
 * explicação correspondente para manter o caso coerente.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("../core/math.js"));
  } else {
    root.SD = root.SD || {};
    root.SD.data = factory(root.SD.math);
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (math) {
  "use strict";

  const { derive } = math;

  // Missões guiadas, em ordem. Cada solução é derivada das regiões disjuntas.
  const MISSIONS = [
    {
      ...derive(2, { a: 15, ab: 10, b: 8, none: 7 }),
      title: "Clube Escolar",
      storyTitle: "O mistério da quadra",
      sets: ["Futebol", "Basquete"],
      story:
        "A lista dos clubes da escola ficou confusa: alguns nomes aparecem em dois esportes. Investigue uma turma de 40 estudantes e descubra quantos estão em cada grupo.",
      clues: [
        { value: 40, text: "estudantes na turma" },
        { value: 25, text: "jogam futebol" },
        { value: 18, text: "jogam basquete" },
        { value: 10, text: "jogam os dois esportes" },
      ],
      labels: {
        a: "Só futebol",
        b: "Só basquete",
        ab: "Os dois esportes",
        none: "Nenhum esporte",
        union: "Pelo menos um esporte",
      },
      note: "Os 10 que jogam os dois já estão incluídos nos 25 do futebol e nos 18 do basquete.",
      hints: [
        "Comece pela interseção: a pista já informa quantos estudantes praticam os dois esportes.",
        "Só futebol = 25 − 10. Para só basquete, use o mesmo raciocínio com o total do basquete.",
        "Para a união, some os totais dos esportes e subtraia a interseção: 25 + 18 − 10.",
        "Quem não pratica nenhum esporte está fora dos dois círculos: universo − união. Confira se as quatro regiões somam 40.",
      ],
    },
    {
      ...derive(2, { a: 34, ab: 28, b: 27, none: 11 }),
      title: "Redes Sociais",
      storyTitle: "Perfis duplicados",
      sets: ["Instagram", "TikTok"],
      story:
        "Uma pesquisa com 100 estudantes encontrou usuários de Instagram e TikTok. Há gente nas duas redes e gente fora delas. Reconstrua o mapa sem duplicar nenhum perfil.",
      clues: [
        { value: 100, text: "estudantes na pesquisa" },
        { value: 62, text: "usam Instagram" },
        { value: 55, text: "usam TikTok" },
        { value: 28, text: "usam as duas redes" },
      ],
      labels: {
        a: "Só Instagram",
        b: "Só TikTok",
        ab: "As duas redes",
        none: "Nenhuma rede",
        union: "Pelo menos uma rede",
      },
      note: "Uma pessoa com dois perfis continua sendo uma única pessoa na união.",
      hints: [
        "Quem usa as duas redes ocupa a região de encontro dos círculos. Essa pista não precisa ser calculada.",
        "Só Instagram = 62 − 28. Desconte os usuários das duas redes também do total do TikTok.",
        "A união é 62 + 55 − 28: a interseção foi somada duas vezes e deve ser descontada uma vez.",
        "O grupo de nenhuma rede é 100 menos a união. As quatro regiões disjuntas devem somar 100.",
      ],
    },
    {
      ...derive(3, {
        a: 40,
        b: 30,
        c: 25,
        ab: 30,
        ac: 25,
        bc: 20,
        abc: 25,
        none: 5,
      }),
      title: "Festa de Lançamento",
      storyTitle: "Três gostos, um caso",
      sets: ["Jogos", "Filmes", "Música"],
      story:
        "Entre 200 convidados de uma festa de lançamento, há fãs de jogos, filmes e música. As listas se cruzam. Encontre o lugar de cada convidado e descubra quem não gosta de nenhuma opção.",
      clues: [
        { value: 200, text: "convidados no universo" },
        { value: 120, text: "gostam de jogos" },
        { value: 105, text: "gostam de filmes" },
        { value: 95, text: "gostam de música" },
        { value: 55, text: "gostam de jogos e filmes" },
        { value: 50, text: "gostam de jogos e música" },
        { value: 45, text: "gostam de filmes e música" },
        { value: 25, text: "gostam dos três" },
      ],
      labels: {
        a: "Só jogos",
        b: "Só filmes",
        c: "Só música",
        ab: "Jogos e filmes, sem música",
        ac: "Jogos e música, sem filmes",
        bc: "Filmes e música, sem jogos",
        abc: "Os três gostos",
        none: "Nenhum dos três",
        union: "Pelo menos uma opção",
      },
      note: "Atenção: as pistas de cada par incluem os 25 convidados que gostam dos três.",
      hints: [
        "Comece pelo centro: 25 gostam dos três. Nas pistas dos pares, esses 25 também estão incluídos.",
        "Jogos e filmes, sem música = 55 − 25. Faça o mesmo nos outros pares antes de calcular as regiões de um só gosto.",
        "Só jogos = 120 − (55 − 25) − (50 − 25) − 25. Aplique o mesmo raciocínio a filmes e música.",
        "União = 120 + 105 + 95 − 55 − 50 − 45 + 25. Some a tripla no fim porque ela foi descontada demais. Nenhum = 200 − união.",
      ],
    },
  ];

  // Cartões da tela de teoria, renderizados dinamicamente por renderTheory.
  const THEORY = [
    {
      symbol: "{ }",
      title: "Conjunto",
      text: "Uma coleção de elementos com alguma característica em comum.",
      example: "A = {Ana, Bia, Caio}: um conjunto de três pessoas.",
    },
    {
      symbol: "U",
      title: "Universo",
      text: "O grupo completo considerado no problema. Todos os conjuntos do caso estão dentro dele.",
      example: "Se a pesquisa é com uma turma de 40 alunos, n(U) = 40.",
    },
    {
      symbol: "n(A)",
      title: "Cardinalidade",
      text: "É a quantidade de elementos distintos de um conjunto. Cada elemento entra uma única vez.",
      example: "Se A = {2, 4, 6}, então n(A) = 3.",
    },
    {
      symbol: "A ∪ B",
      title: "União",
      text: "Reúne quem pertence a A, a B ou a ambos. É a expressão “pelo menos um”.",
      example: "{1, 2} ∪ {2, 3} = {1, 2, 3}.",
    },
    {
      symbol: "A ∩ B",
      title: "Interseção",
      text: "Reúne apenas os elementos que pertencem aos dois conjuntos ao mesmo tempo.",
      example: "{1, 2} ∩ {2, 3} = {2}.",
    },
    {
      symbol: "A − B",
      title: "Diferença",
      text: "Reúne os elementos de A que não pertencem a B. A ordem dos conjuntos importa.",
      example: "{1, 2} − {2, 3} = {1}. Já B − A = {3}.",
    },
    {
      symbol: "Aᶜ",
      title: "Complementar",
      text: "É tudo que está no universo, mas não está em A. O universo precisa ser conhecido.",
      example: "Se U = {1, 2, 3, 4} e A = {1, 2}, então Aᶜ = {3, 4}.",
    },
    {
      symbol: "◯◯",
      title: "Diagrama de Venn",
      text: "Um mapa dos conjuntos. Os círculos mostram os grupos; as partes sobrepostas mostram as interseções.",
      example:
        "O retângulo representa o universo. Fora dos círculos fica quem não está em nenhum deles.",
    },
    {
      symbol: "+ − +",
      title: "Inclusão-exclusão",
      text: "Some os conjuntos e corrija as repetições. Para dois, subtraia a interseção. Para três, subtraia os pares e some a tripla.",
      example:
        "n(A ∪ B) = n(A) + n(B) − n(A ∩ B). Para três: A + B + C − AB − AC − BC + ABC, usando as cardinalidades.",
    },
  ];

  // Contextos reutilizados na geração dos cinco casos finais.
  const CONTEXTS = [
    {
      title: "Intervalo cultural",
      sets: ["Leitura", "Cinema", "Teatro"],
      verb: "participam de",
      group: "estudantes",
      story:
        "A escola mapeou as atividades culturais dos estudantes. Os nomes aparecem em mais de uma lista. Investigue as preferências.",
    },
    {
      title: "Feira de tecnologia",
      sets: ["Robótica", "Programação", "Design"],
      verb: "se interessam por",
      group: "visitantes",
      story:
        "Na feira de tecnologia, visitantes escolheram áreas de interesse. Uma pessoa pode escolher várias áreas. Organize os dados da pesquisa.",
    },
    {
      title: "Festival da escola",
      sets: ["Dança", "Música", "Fotografia"],
      verb: "escolheram",
      group: "participantes",
      story:
        "As inscrições do festival chegaram misturadas. Há participantes em várias oficinas e outros que ainda não escolheram nenhuma. Reconstrua as listas.",
    },
    {
      title: "Biblioteca em movimento",
      sets: ["Aventura", "Fantasia", "Mistério"],
      verb: "leem",
      group: "leitores",
      story:
        "A biblioteca pesquisou os gêneros favoritos de seus leitores. Alguns leem mais de um gênero. Descubra o que as listas revelam.",
    },
    {
      title: "Clube de ciências",
      sets: ["Astronomia", "Biologia", "Química"],
      verb: "estudam",
      group: "integrantes",
      story:
        "O clube de ciências reuniu as escolhas de estudo dos integrantes. As listas têm nomes repetidos. Use as pistas para separar os grupos.",
    },
  ];

  return { MISSIONS, THEORY, CONTEXTS };
});
