/**
 * Testes de unidade dos módulos puros: matemática, tempo, geração de desafios,
 * feedback e conteúdo educativo. Não dependem de navegador nem de servidor.
 */
const test = require("node:test");
const assert = require("node:assert/strict");

const math = require("../js/core/math.js");
const time = require("../js/core/time.js");
const { makeChallenge, makeChallengeSet } = require("../js/core/challenge.js");
const feedback = require("../js/core/feedback.js");
const { MISSIONS, CONTEXTS, THEORY } = require("../js/data/content.js");

/** Gera números reproduzíveis para que os testes não dependam do acaso. */
function seededRng(seed = 123456789) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/** Monta um preenchimento completo do caso, opcionalmente alterando os valores. */
function fullMissionValues(problem, transform = (value) => value) {
  const values = {};
  [...math.keysFor(problem.count), "union"].forEach((key) => {
    values[key] = String(transform(problem.solution[key], key));
  });
  return values;
}

test("deriva universo, união e totais sem contar a interseção duas vezes", () => {
  const result = math.derive(2, { a: 15, ab: 10, b: 8, none: 7 });
  assert.equal(result.universe, 40);
  assert.equal(result.solution.union, 33);
  assert.equal(result.totals.a, 25);
  assert.equal(result.totals.b, 18);
  assert.equal(result.totals.ab, 10);

  const three = math.derive(3, {
    a: 40,
    b: 30,
    c: 25,
    ab: 30,
    ac: 25,
    bc: 20,
    abc: 25,
    none: 5,
  });
  assert.equal(three.universe, 200);
  assert.equal(three.solution.union, 195);
  assert.equal(three.totals.a, 120);
  assert.equal(three.totals.ab, 55);
});

test("mantém as três missões e suas soluções educacionais", () => {
  assert.equal(MISSIONS.length, 3);
  const expected = [
    { a: 15, ab: 10, b: 8, none: 7, union: 33 },
    { a: 34, ab: 28, b: 27, none: 11, union: 89 },
    {
      a: 40,
      b: 30,
      c: 25,
      ab: 30,
      ac: 25,
      bc: 20,
      abc: 25,
      none: 5,
      union: 195,
    },
  ];
  MISSIONS.forEach((mission, index) => {
    assert.deepEqual(mission.solution, expected[index]);
    assert.equal(mission.clues.length >= 4, true);
    assert.equal(mission.hints.length, 4);
    assert.equal(mission.labels.union.length > 0, true);
    assert.equal(
      mission.clues.some((clue) => clue.value === mission.universe),
      true
    );
  });
  assert.equal(MISSIONS[0].universe, 40);
  assert.equal(MISSIONS[1].universe, 100);
  assert.equal(MISSIONS[2].universe, 200);
  assert.equal(THEORY.length, 9);
  assert.equal(CONTEXTS.length, 5);
});

test("calcula a pontuação da missão com piso de 100", () => {
  assert.equal(math.missionPoints(0, 0), 300);
  assert.equal(math.missionPoints(1, 0), 270);
  assert.equal(math.missionPoints(0, 2), 260);
  assert.equal(math.missionPoints(2, 1), 220);
  assert.equal(math.missionPoints(99, 99), 100);
});

test("define 60s para dois conjuntos e 90s para três no desafio", () => {
  assert.equal(math.TIMING.missionDurationMs, 0);
  assert.equal(math.challengeDurationMsFor(2), 60000);
  assert.equal(math.challengeDurationMsFor(3), 90000);
  assert.equal(time.formatCountdown(math.challengeDurationMsFor(3)), "01:30");
});

test("parseia somente inteiros não negativos dentro do universo", () => {
  assert.equal(math.parseAnswer(" 7 ", 10), 7);
  assert.equal(math.parseAnswer("0", 10), 0);
  assert.equal(math.parseAnswer("10", 10), 10);
  assert.equal(math.parseAnswer("11", 10), null);
  assert.equal(math.parseAnswer("-1", 10), null);
  assert.equal(math.parseAnswer("1.5", 10), null);
  assert.equal(math.parseAnswer("abc", 10), null);
  assert.equal(math.parseAnswer("", 10), null);
  assert.equal(math.parseAnswer(null, 10), null);
});

test("avalia missões completas e respostas finais", () => {
  const mission = MISSIONS[0];
  const correctValues = fullMissionValues(mission);
  assert.deepEqual(math.assess(mission, correctValues), {
    valid: true,
    correct: true,
    wrong: [],
  });

  const wrongValues = { ...correctValues, a: "14" };
  const wrong = math.assess(mission, wrongValues);
  assert.equal(wrong.valid, true);
  assert.equal(wrong.correct, false);
  assert.deepEqual(wrong.wrong, ["a"]);

  const invalid = math.assess(mission, { ...correctValues, union: "x" });
  assert.equal(invalid.valid, false);
  assert.equal(invalid.correct, false);

  const challenge = {
    universe: 50,
    question: { answer: 12 },
  };
  assert.deepEqual(math.assess(challenge, { final: "12" }, true), {
    valid: true,
    correct: true,
    wrong: [],
  });
  assert.deepEqual(math.assess(challenge, { final: "" }, true), {
    valid: false,
    correct: false,
    wrong: ["final"],
  });
});

test("gera 10 mil desafios coerentes e determina a resposta correta", () => {
  const rng = seededRng();
  let checks = 0;
  const counts = new Set();
  const questionTypes = new Set();

  for (let index = 0; index < 10000; index++) {
    const problem = makeChallenge(index, rng, CONTEXTS);
    counts.add(problem.count);
    questionTypes.add(problem.question.type);

    assert.equal([2, 3].includes(problem.count), true);
    assert.equal(problem.sets.length, problem.count);
    assert.equal(
      problem.clues.some((clue) => clue.value === problem.universe),
      true
    );
    assert.equal(Number.isInteger(problem.question.answer), true);
    assert.equal(problem.question.answer >= 0, true);
    assert.equal(problem.question.answer <= problem.universe, true);

    const regionKeys = math.keysFor(problem.count);
    const sumRegions = regionKeys.reduce((sum, key) => sum + problem.solution[key], 0);
    assert.equal(sumRegions, problem.universe);
    assert.equal(
      problem.solution.union,
      regionKeys
        .filter((key) => key !== "none")
        .reduce((sum, key) => sum + problem.solution[key], 0)
    );

    const answers = math.assess(problem, { final: String(problem.question.answer) }, true);
    assert.equal(answers.valid, true);
    assert.equal(answers.correct, true);

    const expected = {
      union: problem.solution.union,
      none: problem.solution.none,
      a: problem.solution.a,
      one: problem.solution.a + problem.solution.b + (problem.solution.c || 0),
      ab: problem.solution.ab,
    };
    assert.equal(problem.question.answer, expected[problem.question.type]);
    checks += 12;
  }

  assert.deepEqual([...counts].sort(), [2, 3]);
  assert.deepEqual([...questionTypes].sort(), ["a", "ab", "none", "one", "union"]);
  assert.equal(checks, 120000);
});

test("cria sempre cinco casos no desafio e aceita contextos determinísticos", () => {
  const set = makeChallengeSet(seededRng(42), CONTEXTS);
  assert.equal(set.length, 5);
  set.forEach((problem) => {
    assert.equal(problem.storyTitle, "Um novo indício");
    assert.equal(problem.hints.length, 3);
  });
  assert.throws(() => makeChallenge(0, Math.random, []), /contexto/);
});

test("diagnostica campos vazios, inválidos e incorretos sem revelar o gabarito", () => {
  const mission = MISSIONS[0];
  const correct = fullMissionValues(mission);
  const ok = feedback.diagnoseMission(mission, correct);
  assert.equal(ok.valid, true);
  assert.equal(ok.correct, true);
  assert.deepEqual(ok.wrong, []);

  const empty = feedback.diagnoseMission(mission, { ...correct, a: "" });
  assert.equal(empty.valid, false);
  assert.equal(empty.correct, false);
  assert.deepEqual(empty.missing, ["a"]);
  assert.deepEqual(empty.invalid, []);

  const invalid = feedback.diagnoseMission(mission, { ...correct, union: "x" });
  assert.deepEqual(invalid.invalid, ["union"]);

  const message = feedback.buildMissionFeedback(mission, invalid);
  assert.match(message, /números inteiros/);
  assert.match(message, /30 pontos/);
  assert.equal(message.includes(String(mission.solution.union)), false);
  assert.equal(message.includes("A resposta correta"), false);

  const wrongExclusive = feedback.diagnoseMission(mission, { ...correct, a: "14" });
  assert.match(feedback.buildMissionFeedback(mission, wrongExclusive), /regiões de um só conjunto/);
  assert.equal(feedback.buildMissionFeedback(mission, wrongExclusive).includes("15"), false);

  const wrongPair = feedback.diagnoseMission(mission, { ...correct, ab: "9" });
  assert.equal(wrongPair.entries.find((entry) => entry.key === "ab").category, "pair2");
  assert.match(feedback.buildMissionFeedback(mission, wrongPair), /pista de interseção/);

  const wrongNone = feedback.diagnoseMission(mission, { ...correct, none: "8" });
  assert.match(feedback.buildMissionFeedback(mission, wrongNone), /fora dos círculos/);

  const wrongUnion = feedback.diagnoseMission(mission, { ...correct, union: "30" });
  assert.match(feedback.buildMissionFeedback(mission, wrongUnion), /Para a união/);
  assert.match(feedback.buildMissionFeedback(mission, wrongUnion), /mais de um tipo|interseções/);

  assert.match(
    feedback.buildValidationMessage(mission, empty),
    /^Preencha todos os campos antes de verificar\. Nenhum ponto foi descontado\.$/
  );
  assert.match(feedback.buildValidationMessage(mission, invalid), /Nenhum ponto foi descontado/);
  const both = feedback.diagnoseMission(mission, { ...correct, a: "", union: "x" });
  assert.match(feedback.buildValidationMessage(mission, both), /números inteiros/);

  const challenge = { universe: mission.universe, question: { answer: 10 } };
  assert.equal(feedback.diagnoseChallenge(challenge, "").missing[0], "final");
  assert.equal(feedback.diagnoseChallenge(challenge, "x").invalid[0], "final");
  assert.equal(feedback.diagnoseChallenge(challenge, "10").entries[0].category, "final");
  assert.match(feedback.buildChallengeInvalidMessage(challenge), /relógio continua/);

  const wrongChallenge = feedback.buildChallengeFeedback({});
  assert.match(wrongChallenge, /inclusão-exclusão/);
  assert.equal(wrongChallenge.includes("A resposta correta"), false);
  assert.equal(wrongChallenge.includes("Resposta:"), false);
  const timedOutChallenge = feedback.buildChallengeFeedback({ timedOut: true });
  assert.match(timedOutChallenge, /Tempo esgotado/);
  assert.equal(timedOutChallenge.includes("A resposta correta"), false);
  assert.match(feedback.buildChallengeFeedback({ correct: true }), /\+100 pontos/);
});

test("formata cronômetro e contagem regressiva", () => {
  assert.equal(time.formatDuration(0), "00:00");
  assert.equal(time.formatDuration(999), "00:00");
  assert.equal(time.formatDuration(1000), "00:01");
  assert.equal(time.formatDuration(61000), "01:01");
  assert.equal(time.formatCountdown(60000), "01:00");
  assert.equal(time.formatCountdown(59999), "01:00");
  assert.equal(time.formatCountdown(1001), "00:02");
  assert.equal(time.formatCountdown(-50), "00:00");
});
