/**
 * Diagnostica as respostas e produz mensagens educativas.
 * Durante a missão, o texto explica a categoria do erro e orienta a revisão,
 * mas não revela o valor correto de cada região.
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

  /** Relaciona a chave da região à ideia matemática que o aluno precisa aplicar. */
  function categoryFor(key, count = 3) {
    if (key === "none") return "outside";
    if (key === "union") return "union";
    if (key === "abc") return "triple";
    if (["ab", "ac", "bc"].includes(key)) return count === 2 ? "pair2" : "pair";
    if (key === "final") return "final";
    return "exclusive";
  }

  // Orientações por categoria: curtas o bastante para caber no feedback da tela.
  const GUIDANCE = {
    outside:
      "Quem fica fora dos círculos é o universo menos a união. Confira a união antes de preencher esta região.",
    union:
      "Para a união, some os totais dos conjuntos e desconte as interseções contadas mais de uma vez.",
    triple:
      "O centro representa quem pertence aos três grupos e precisa ser contado uma única vez.",
    pair: "As pistas de pares incluem quem está nos três. Subtraia a interseção tripla antes de preencher as regiões de par.",
    pair2:
      "A pista de interseção já informa quantas pessoas estão nos dois grupos; use-a para separar as regiões exclusivas.",
    exclusive:
      "Nas regiões de um só conjunto, retire do total do conjunto todas as interseções que já foram contadas.",
  };

  /**
   * Compara todos os campos da missão com o gabarito.
   * Separa campos vazios, inválidos e incorretos para que o app aplique o
   * destaque e a mensagem adequados sem consumir tentativa por campo vazio.
   */
  function diagnoseMission(problem, values) {
    const keys = [...keysFor(problem.count), "union"];
    const entries = keys.map((key) => {
      const raw = values[key];
      const parsed = parseAnswer(raw, problem.universe);
      const expected = problem.solution[key];
      return {
        key,
        label: problem.labels[key],
        category: categoryFor(key, problem.count),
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

  /** Valida a única resposta do desafio e informa se ela está correta. */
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
          category: "final",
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

  /** Recupera a orientação correspondente à categoria da primeira região errada. */
  function guidanceFor(problem, key) {
    return GUIDANCE[categoryFor(key, problem.count)];
  }

  /** Mensagem exibida após uma verificação incorreta de missão. */
  function buildMissionFeedback(problem, diagnosis) {
    const first = diagnosis.wrong[0];
    const quantity = diagnosis.wrong.length;
    const fields = quantity === 1 ? "campo precisa" : "campos precisam";
    const wrongEntries = diagnosis.entries.filter((entry) => diagnosis.wrong.includes(entry.key));
    const manyCategories = new Set(wrongEntries.map((entry) => entry.category)).size > 1;
    const extra = manyCategories
      ? " Há mais de um tipo de região para revisar; aplique a mesma lógica aos outros campos."
      : "";
    const integerWarning = diagnosis.valid
      ? ""
      : `Use apenas números inteiros de 0 a ${problem.universe}. `;
    return `${quantity} ${fields} de revisão: ${problem.labels[first]}. ${integerWarning}${guidanceFor(problem, first)}${extra} Cada verificação incorreta reduz 30 pontos do valor final (mínimo de 100).`;
  }

  /** Feedback imediato do desafio, sem revelar a resposta correta. */
  function buildChallengeFeedback({ correct = false, timedOut = false } = {}) {
    if (correct) {
      return "Dedução correta! +100 pontos. Confira a explicação e avance para o próximo caso.";
    }
    if (timedOut) {
      return "Tempo esgotado. Confira a explicação abaixo para revisar a pergunta e o raciocínio; cada pista ensina uma estratégia.";
    }
    return "Essa dedução não fechou. Confira a explicação abaixo para comparar seu raciocínio com a inclusão-exclusão e descobrir onde a contagem se repetiu.";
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
    categoryFor,
    buildMissionFeedback,
    buildChallengeFeedback,
    buildValidationMessage,
    buildChallengeInvalidMessage,
    guidanceFor,
  };
});
