/**
 * Gera os cinco problemas do desafio final.
 * A fonte de aleatoriedade é recebida como parâmetro para que os testes possam
 * repetir exatamente a mesma sequência de casos usando uma semente fixa.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./math.js"));
  } else {
    root.SD = root.SD || {};
    root.SD.challenge = factory(root.SD.math);
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (math) {
  "use strict";

  const { derive, keysFor } = math;

  /** Sorteia um inteiro entre min e max, incluindo os dois extremos. */
  function randomInt(min, max, rng = Math.random) {
    return Math.floor(rng() * (max - min + 1)) + min;
  }

  /**
   * Monta um caso com duas ou três opções, regiões disjuntas e uma pergunta.
   * Os totais são derivados das regiões para que as pistas nunca se contradigam.
   */
  function makeChallenge(index, rng = Math.random, contexts = []) {
    if (!Array.isArray(contexts) || contexts.length === 0) {
      throw new Error("makeChallenge precisa receber ao menos um contexto.");
    }

    const context = contexts[index % contexts.length];
    const count = randomInt(2, 3, rng);
    const regions = {};
    keysFor(count).forEach((key) => {
      regions[key] = randomInt(key === "none" ? 0 : 2, 24, rng);
    });

    const data = derive(count, regions);
    const [a, b, c] = context.sets;
    // Os rótulos deixam explícito quando uma região de par exclui o terceiro conjunto.
    const labels = {
      a: `Só ${a.toLowerCase()}`,
      b: `Só ${b.toLowerCase()}`,
      c: `Só ${c.toLowerCase()}`,
      ab: count === 2 ? `${a} e ${b}` : `${a} e ${b}, sem ${c.toLowerCase()}`,
      ac: `${a} e ${c}, sem ${b.toLowerCase()}`,
      bc: `${b} e ${c}, sem ${a.toLowerCase()}`,
      abc: "As três opções",
      none: "Nenhuma opção",
      union: "Pelo menos uma opção",
    };

    // O aluno recebe apenas os totais, nunca os valores internos das regiões.
    const clues = [
      { value: data.universe, text: `${context.group} na pesquisa` },
      { value: data.totals.a, text: `${context.verb} ${a.toLowerCase()}` },
      { value: data.totals.b, text: `${context.verb} ${b.toLowerCase()}` },
    ];
    if (count === 3) {
      clues.push({ value: data.totals.c, text: `${context.verb} ${c.toLowerCase()}` });
    }
    clues.push({
      value: data.totals.ab,
      text: `${context.verb} ${a.toLowerCase()} e ${b.toLowerCase()}`,
    });
    if (count === 3) {
      clues.push(
        { value: data.totals.ac, text: `${context.verb} ${a.toLowerCase()} e ${c.toLowerCase()}` },
        { value: data.totals.bc, text: `${context.verb} ${b.toLowerCase()} e ${c.toLowerCase()}` },
        { value: data.totals.abc, text: "escolheram as três opções" }
      );
    }

    // A pergunta final é sorteada entre as que fazem sentido para a quantidade de conjuntos.
    const questions = [
      {
        type: "union",
        text: "Quantas pessoas escolheram pelo menos uma opção?",
        answer: data.solution.union,
        explanation: "Use a inclusão-exclusão para contar a união, corrigindo as repetições.",
      },
      {
        type: "none",
        text: "Quantas pessoas não escolheram nenhuma das opções?",
        answer: regions.none,
        explanation: `Nenhuma = universo − união = ${data.universe} − ${data.solution.union} = ${regions.none}.`,
      },
      {
        type: "a",
        text: `Quantas pessoas escolheram somente ${a.toLowerCase()}?`,
        answer: regions.a,
        explanation:
          count === 2
            ? `Só A = n(A) − n(A ∩ B) = ${data.totals.a} − ${data.totals.ab} = ${regions.a}.`
            : `Só A = n(A) − n(A ∩ B) − n(A ∩ C) + n(A ∩ B ∩ C) = ${data.totals.a} − ${data.totals.ab} − ${data.totals.ac} + ${data.totals.abc} = ${regions.a}.`,
      },
      {
        type: "one",
        text: "Quantas pessoas escolheram exatamente uma opção?",
        answer: regions.a + regions.b + (regions.c || 0),
        explanation: `Exatamente uma = soma das regiões de um só conjunto = ${regions.a} + ${regions.b}${count === 3 ? ` + ${regions.c}` : ""} = ${regions.a + regions.b + (regions.c || 0)}.`,
      },
    ];
    if (count === 3) {
      questions.push({
        type: "ab",
        text: `Quantas pessoas escolheram ${a.toLowerCase()} e ${b.toLowerCase()}, mas não ${c.toLowerCase()}?`,
        answer: regions.ab,
        explanation: `A e B, sem C = n(A ∩ B) − n(A ∩ B ∩ C) = ${data.totals.ab} − ${data.totals.abc} = ${regions.ab}.`,
      });
    }

    return {
      ...data,
      title: context.title,
      storyTitle: "Um novo indício",
      story: context.story,
      sets: context.sets.slice(0, count),
      labels,
      clues,
      note:
        count === 3
          ? "Os pares incluem a região dos três. O rascunho é opcional: responda à pergunta final."
          : "O rascunho é opcional. Apenas a resposta da pergunta final vale pontos.",
      question: questions[randomInt(0, questions.length - 1, rng)],
      hints: [
        "Observe o que a pergunta pede: “pelo menos uma” é união; “nenhuma” fica fora dos círculos; “somente” exclui as interseções.",
        count === 3
          ? "Comece pelo centro e desconte a interseção tripla dos pares. Depois encontre as regiões de um só conjunto."
          : "Desconte a interseção de cada conjunto para achar suas regiões exclusivas.",
        "Para a união, some os conjuntos e subtraia os pares. Se houver três conjuntos, some a interseção tripla no fim.",
      ],
    };
  }

  /** Cria os cinco casos do desafio final usando a mesma fonte de aleatoriedade. */
  function makeChallengeSet(rng = Math.random, contexts = []) {
    return Array.from({ length: 5 }, (_, index) => makeChallenge(index, rng, contexts));
  }

  return { randomInt, makeChallenge, makeChallengeSet };
});
