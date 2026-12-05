/**
 * Núcleo matemático do Set Detective.
 * Funções puras: não acessam DOM, estado do jogador ou APIs do navegador.
 * As regiões ab, ac e bc excluem a interseção tripla.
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

  const SCORE = Object.freeze({
    missionBase: 300,
    missionMinimum: 100,
    missionErrorPenalty: 30,
    missionHintPenalty: 20,
    challenge: 100,
    maximum: 1400,
  });

  const TIMING = Object.freeze({
    missionDurationMs: 0,
    challengeTwoSetDurationMs: 60000,
    challengeThreeSetDurationMs: 90000,
    warningMs: 10000,
    tickIntervalMs: 200,
  });

  /** Casos de dois conjuntos mantêm 60s; os de três recebem 90s. */
  function challengeDurationMsFor(count) {
    return count === 3 ? TIMING.challengeThreeSetDurationMs : TIMING.challengeTwoSetDurationMs;
  }

  const sum = (values) => values.reduce((total, value) => total + value, 0);

  /** Lista as regiões que o jogador deve preencher em um problema. */
  function keysFor(count) {
    return count === 2
      ? ["a", "ab", "b", "none"]
      : ["a", "b", "c", "ab", "ac", "bc", "abc", "none"];
  }

  /** Calcula universo, união e totais de cada conjunto a partir das regiões. */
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

  /** Converte a resposta digitada em inteiro válido dentro do universo. */
  function parseAnswer(value, max) {
    const text = String(value ?? "").trim();
    if (!/^\d+$/.test(text)) return null;
    const number = Number(text);
    return Number.isSafeInteger(number) && number >= 0 && number <= max ? number : null;
  }

  /** Avalia uma missão completa ou a resposta final de um desafio. */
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

  /** Pontuação da missão ao ser resolvida corretamente. */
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
