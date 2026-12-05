/**
 * Diagnóstico das respostas e mensagens educativas.
 * As mensagens usam rótulos e pistas, sem expor o gabarito durante a missão.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./math.js"));
  } else {
    root.SD = root.SD || {};
    root.SD.feedback = factory(root.SD.math);
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (math) {
  "use strict";

  const { keysFor, parseAnswer } = math;

  const isBlank = (value) => String(value ?? "").trim() === "";

  /** Classifica cada campo da missão e aponta os que precisam de revisão. */
  function diagnoseMission(problem, values) {
    const keys = [...keysFor(problem.count), "union"];
    const entries = keys.map((key) => {
      const raw = values[key];
      const parsed = parseAnswer(raw, problem.universe);
      const expected = problem.solution[key];
      return {
        key,
        label: problem.labels[key],
        raw,
        parsed,
        expected,
        missing: isBlank(raw),
        invalid: !isBlank(raw) && parsed === null,
        correct: parsed === expected,
      };
    });

    const missing = entries.filter((entry) => entry.missing).map((entry) => entry.key);
    const invalid = entries.filter((entry) => entry.invalid).map((entry) => entry.key);
    const wrong = entries.filter((entry) => !entry.correct).map((entry) => entry.key);

    return {
      valid: missing.length === 0 && invalid.length === 0,
      correct: wrong.length === 0,
      wrong,
      missing,
      invalid,
      entries,
    };
  }

  /** Classifica a resposta final do desafio. */
  function diagnoseChallenge(problem, value) {
    const parsed = parseAnswer(value, problem.universe);
    const missing = isBlank(value);
    const invalid = !missing && parsed === null;
    const correct = parsed === problem.question.answer;
    return {
      valid: !missing && !invalid,
      correct,
      wrong: correct ? [] : ["final"],
      missing: missing ? ["final"] : [],
      invalid: invalid ? ["final"] : [],
      parsed,
      entries: [
        {
          key: "final",
          label: "resposta final",
          raw: value,
          parsed,
          expected: problem.question.answer,
          missing,
          invalid,
          correct,
        },
      ],
    };
  }

  function guidanceFor(problem, key) {
    if (key === "none") {
      return "Fora dos círculos: universo menos a união.";
    }
    if (key === "union") {
      return "Na união, corrija as interseções contadas mais de uma vez.";
    }
    if (key === "abc") {
      return "O centro é a quantidade de pessoas que pertencem aos três grupos.";
    }
    if (["ab", "ac", "bc"].includes(key)) {
      return problem.count === 3
        ? "A pista do par inclui os três: desconte a interseção tripla."
        : "A pista informa diretamente quantas pessoas pertencem aos dois grupos.";
    }
    return "Para achar quem está em um só grupo, retire as regiões compartilhadas do total desse grupo.";
  }

  /** Mensagem exibida após uma verificação incorreta de missão. */
  function buildMissionFeedback(problem, diagnosis) {
    const first = diagnosis.wrong[0];
    const quantity = diagnosis.wrong.length;
    const fields = quantity === 1 ? "campo precisa" : "campos precisam";
    const integerWarning = diagnosis.valid
      ? ""
      : `Use apenas números inteiros de 0 a ${problem.universe}. `;
    return `${quantity} ${fields} de revisão: ${problem.labels[first]}. ${integerWarning}${guidanceFor(problem, first)} −30 pontos no valor da missão (mínimo de 100 ao resolver).`;
  }

  /** Mensagem de bloqueio: nenhum campo vazio ou inválido consome tentativa. */
  function buildValidationMessage(problem, diagnosis) {
    if (diagnosis.missing.length && diagnosis.invalid.length) {
      return `Preencha todos os campos antes de verificar. Use apenas números inteiros de 0 a ${problem.universe} nos campos destacados. Nenhum ponto foi descontado.`;
    }
    if (diagnosis.missing.length) {
      return "Preencha todos os campos antes de verificar. Nenhum ponto foi descontado.";
    }
    return `Use apenas números inteiros de 0 a ${problem.universe} nos campos destacados. Nenhum ponto foi descontado.`;
  }

  /** Mensagem exibida quando a resposta final do desafio é inválida. */
  function buildChallengeInvalidMessage(problem) {
    return `Digite um número inteiro de 0 a ${problem.universe} na resposta final. Nenhum ponto foi descontado e o relógio continua correndo.`;
  }

  return {
    diagnoseMission,
    diagnoseChallenge,
    buildMissionFeedback,
    buildValidationMessage,
    buildChallengeInvalidMessage,
    guidanceFor,
  };
});
