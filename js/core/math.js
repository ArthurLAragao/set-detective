/**
 * Regras matemáticas puras do Set Detective.
 * Este módulo não acessa DOM, estado da partida nem APIs do navegador.
 * Convenção importante: as regiões ab, ac e bc guardam somente quem pertence
 * àquele par, sem a interseção tripla; quem está nos três fica na região abc.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.SD = root.SD || {};
    root.SD.math = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  // Posições percentuais usadas para colocar os campos sobre o diagrama de Venn.
  const REGIONS = {
    a: { short: "Só A", xy2: [27, 48], xy3: [29, 27] },
    b: { short: "Só B", xy2: [73, 48], xy3: [71, 27] },
    c: { short: "Só C", xy3: [50, 77] },
    ab: { short: "A ∩ B", xy2: [50, 48], xy3: [50, 21] },
    ac: { short: "A ∩ C", xy3: [35.5, 55] },
    bc: { short: "B ∩ C", xy3: [64.5, 55] },
    abc: { short: "A ∩ B ∩ C", xy3: [50, 46] },
    none: { short: "Nenhum", xy2: [87, 86], xy3: [89, 88] },
  };

  // Valores centralizados para evitar divergência entre jogo, textos e testes.
  const SCORE = Object.freeze({
    missionBase: 300,
    missionMinimum: 100,
    missionErrorPenalty: 30,
    missionHintPenalty: 20,
    challenge: 100,
    maximum: 1400,
  });

  // Tempos em milissegundos; o desafio ganha mais tempo quando há três conjuntos.
  const TIMING = Object.freeze({
    missionDurationMs: 0,
    challengeTwoSetDurationMs: 60000,
    challengeThreeSetDurationMs: 90000,
    warningMs: 10000,
    tickIntervalMs: 200,
  });

  /** Retorna 90 s para três conjuntos e 60 s para os demais casos. */
  function challengeDurationMsFor(count) {
    return count === 3 ? TIMING.challengeThreeSetDurationMs : TIMING.challengeTwoSetDurationMs;
  }

  const sum = (values) => values.reduce((total, value) => total + value, 0);

  /** Lista, na ordem exibida, as regiões que o jogador deve preencher. */
  function keysFor(count) {
    return count === 2
      ? ["a", "ab", "b", "none"]
      : ["a", "b", "c", "ab", "ac", "bc", "abc", "none"];
  }

  /**
   * Recebe as regiões exclusivas e deriva as pistas exibidas ao jogador:
   * universo, união e totais de cada conjunto e de cada interseção.
   */
  function derive(count, regions) {
    const r = { c: 0, ac: 0, bc: 0, abc: 0, ...regions };
    const union = sum(
      keysFor(count)
        .filter((key) => key !== "none")
        .map((key) => r[key])
    );
    return {
      count,
      solution: { ...regions, union },
      universe: union + r.none,
      totals: {
        a: r.a + r.ab + r.ac + r.abc,
        b: r.b + r.ab + r.bc + r.abc,
        c: r.c + r.ac + r.bc + r.abc,
        ab: r.ab + r.abc,
        ac: r.ac + r.abc,
        bc: r.bc + r.abc,
        abc: r.abc,
      },
    };
  }

  /**
   * Converte a resposta em inteiro não negativo dentro do universo.
   * Retorna null para vazio, texto, número decimal ou valor fora do intervalo.
   */
  function parseAnswer(value, max) {
    const text = String(value ?? "").trim();
    if (!/^\d+$/.test(text)) return null;
    const number = Number(text);
    return Number.isSafeInteger(number) && number >= 0 && number <= max ? number : null;
  }

  /** Confere todas as regiões de uma missão ou apenas a resposta final do desafio. */
  function assess(problem, values, challenge = false) {
    if (challenge) {
      const parsed = parseAnswer(values.final, problem.universe);
      return {
        valid: parsed !== null,
        correct: parsed === problem.question.answer,
        wrong: parsed === problem.question.answer ? [] : ["final"],
      };
    }

    const keys = [...keysFor(problem.count), "union"];
    const wrong = keys.filter(
      (key) => parseAnswer(values[key], problem.universe) !== problem.solution[key]
    );
    return {
      valid: keys.every((key) => parseAnswer(values[key], problem.universe) !== null),
      correct: wrong.length === 0,
      wrong,
    };
  }

  /** Calcula o valor final da missão, sempre respeitando o piso de 100 pontos. */
  const missionPoints = (errors, hints) =>
    Math.max(
      SCORE.missionMinimum,
      SCORE.missionBase - errors * SCORE.missionErrorPenalty - hints * SCORE.missionHintPenalty
    );

  return {
    REGIONS,
    SCORE,
    TIMING,
    challengeDurationMsFor,
    keysFor,
    derive,
    parseAnswer,
    assess,
    missionPoints,
  };
});
