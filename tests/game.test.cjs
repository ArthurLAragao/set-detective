/**
 * Testes de integração das regras da partida: sessão, pontuação, relógio e
 * resumo final, todos executados em Node sem interface.
 */
const test = require("node:test");
const assert = require("node:assert/strict");

const math = require("../js/core/math.js");
const scoring = require("../js/core/scoring.js");
const clockModule = require("../js/services/clock.js");
const { createSession } = require("../js/state/session.js");
const { MISSIONS, CONTEXTS } = require("../js/data/content.js");

/** Mantém a sequência do desafio estável entre execuções. */
function seededRng(seed = 987654321) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/** Cria uma sessão completa com o mesmo gerador determinístico em todos os testes. */
function newSession() {
  return createSession({
    missions: MISSIONS,
    contexts: CONTEXTS,
    rng: seededRng(15),
  });
}

test("session conduz missões, dicas, pontuação e desafio até o resultado", () => {
  const session = newSession();
  session.begin();
  assert.equal(session.state.active, true);
  assert.equal(session.state.stage, "mission");
  assert.equal(session.state.score, 0);
  assert.equal(session.currentProblem().title, "Clube Escolar");

  assert.equal(session.advance().done, false);
  assert.equal(session.state.mission, 0);

  assert.equal(session.revealHint(), 1);
  assert.equal(session.revealHint(), 2);
  assert.equal(session.state.hintCount, 2);

  const wrong = session.recordMissionAttempt({ valid: true, correct: false }, 1000);
  assert.deepEqual(wrong, { correct: false });
  assert.equal(session.state.errors, 1);
  assert.equal(session.state.attempts, 1);

  const resolved = session.recordMissionAttempt({ valid: true, correct: true }, 5000);
  assert.equal(resolved.points, 230);
  assert.equal(session.state.score, 230);
  assert.equal(session.state.resolved, true);
  assert.equal(session.state.hits, 1);
  assert.equal(session.state.completedMissions[0].time, 5000);
  assert.equal(session.state.completedMissions[0].hints, 2);

  session.advance();
  assert.equal(session.state.mission, 1);
  assert.equal(session.state.resolved, false);
  assert.equal(session.state.hintCount, 0);
  session.recordMissionAttempt({ valid: true, correct: true }, 2000);

  session.advance();
  assert.equal(session.state.mission, 2);
  session.recordMissionAttempt({ valid: true, correct: true }, 1000);

  session.advance();
  assert.equal(session.state.stage, "challenge");
  assert.equal(session.state.challenge, 0);
  assert.equal(session.state.challenges.length, 5);

  session.recordChallengeAttempt({ valid: true, correct: true });
  session.advance();
  session.recordChallengeTimeout();
  session.advance();
  session.recordChallengeAttempt({ valid: true, correct: true });
  session.advance();
  session.recordChallengeAttempt({ valid: true, correct: true });
  session.advance();
  session.recordChallengeAttempt({ valid: true, correct: true });
  const transition = session.advance();
  assert.equal(transition.done, true);
  assert.equal(session.state.finished, true);
  assert.equal(session.state.challenge, 4);

  assert.equal(session.state.score, 1230);
  assert.equal(session.state.attempts, 9);
  assert.equal(session.state.hits, 7);
  assert.equal(session.state.completedChallenges.length, 5);
  assert.equal(session.state.completedChallenges.filter((item) => item.timedOut).length, 1);

  session.finish();
  const summary = scoring.buildResultsSummary(session.state);
  assert.equal(summary.score, 1230);
  assert.equal(summary.finalHits, 4);
  assert.equal(summary.accuracy, 78);
  assert.equal(summary.best.title, "Festa de Lançamento");
  assert.equal(summary.bestDetail, "300 pontos · 00:01");
  assert.match(summary.personalMessage, /resolveu 4 dos 5/);
  assert.equal(summary.missions.length, 3);
  assert.equal(summary.challenges.length, 5);
});

test("session revela dicas apenas sob demanda e para no último índice", () => {
  const session = newSession();
  session.begin();
  const total = session.currentProblem().hints.length;
  for (let index = 1; index <= total; index++) {
    assert.equal(session.revealHint(), index);
  }
  assert.equal(session.revealHint(), null);
  assert.equal(session.state.hintCount, total);
  session.recordMissionAttempt({ valid: true, correct: true }, 0);
  assert.equal(session.state.completedMissions[0].hints, total);
  assert.equal(session.state.score, 300 - total * 20);
});

test("session impede ações depois de resolver o caso e calcula piso de pontos", () => {
  const session = newSession();
  session.begin();
  assert.equal(session.recordMissionAttempt({ valid: false, correct: false }, 0), null);
  assert.equal(session.state.attempts, 0);
  assert.equal(session.state.errors, 0);
  session.recordMissionAttempt({ valid: true, correct: true }, 0);
  assert.equal(session.state.score, 300);
  assert.equal(session.revealHint(), null);
  assert.equal(session.recordMissionAttempt({ valid: true, correct: true }, 0), null);
  session.advance();

  for (let index = 0; index < 99; index++)
    session.recordMissionAttempt({ valid: true, correct: false }, 0);
  const result = session.recordMissionAttempt({ valid: true, correct: true }, 0);
  assert.equal(result.points, 100);
});

test("scoring escolhe a melhor missão por pontos e, no empate, por tempo", () => {
  assert.equal(scoring.accuracy(0, 0), 0);
  assert.equal(scoring.accuracy(4, 3), 75);
  assert.equal(scoring.bestMission([]), null);
  const best = scoring.bestMission([
    { title: "A", points: 200, time: 1000 },
    { title: "B", points: 300, time: 3000 },
    { title: "C", points: 300, time: 1000 },
  ]);
  assert.equal(best.title, "C");
});

test("clock conta para cima e para baixo usando timestamps reais", () => {
  let now = 0;
  let intervalCallback = null;
  const ticks = [];
  const warnings = [];
  const expirations = [];
  const clock = clockModule.createClock({
    now: () => now,
    onTick: (snapshot) => ticks.push(snapshot),
    onWarning: (snapshot) => warnings.push(snapshot),
    onExpire: (snapshot) => expirations.push(snapshot),
    setIntervalFn: (callback) => {
      intervalCallback = callback;
      return 1;
    },
    clearIntervalFn: () => {
      intervalCallback = null;
    },
  });

  clock.reset({ mode: "up" });
  assert.equal(clock.getSnapshot().display, "00:00");
  clock.start();
  now = 1500;
  assert.equal(clock.getElapsedMs(), 1500);
  assert.equal(clock.getSnapshot().display, "00:01");
  clock.pause();
  assert.equal(clock.getSnapshot().running, false);
  assert.equal(clock.getSnapshot().elapsedMs, 1500);
  now = 2000;
  clock.start();
  now = 2500;
  assert.equal(clock.getSnapshot().display, "00:02");
  clock.pause();
  assert.equal(clock.getSnapshot().elapsedMs, 2000);
  assert.ok(ticks.length > 0);
  assert.equal(expirations.length, 0);

  now = 100000;
  clock.reset({ mode: "down", duration: 60000 });
  assert.equal(clock.getSnapshot().display, "01:00");
  clock.start();
  now = 150000;
  intervalCallback();
  assert.equal(clock.getSnapshot().display, "00:10");
  assert.equal(clock.getSnapshot().urgent, true);
  assert.equal(warnings.length, 1);
  now = 160000;
  intervalCallback();
  assert.equal(expirations.length, 1);
  assert.equal(clock.getSnapshot().display, "00:00");
  assert.equal(clock.getSnapshot().running, false);
  intervalCallback?.();
  assert.equal(expirations.length, 1);

  clock.reset({ mode: "down", duration: 90000 });
  assert.equal(clock.getSnapshot().display, "01:30");
  assert.equal(clock.getSnapshot().urgent, false);
});

test("clock pausa e retoma mantendo o tempo restante", () => {
  let now = 0;
  const clock = clockModule.createClock({
    now: () => now,
    setIntervalFn: () => 1,
    clearIntervalFn: () => {},
  });
  clock.reset({ mode: "down", duration: 60000 });
  clock.start();
  now = 20000;
  clock.pause();
  assert.equal(clock.getSnapshot().display, "00:40");
  now = 90000;
  clock.start();
  now = 100000;
  assert.equal(clock.getSnapshot().display, "00:30");
  clock.pause();
  assert.equal(clock.getSnapshot().remainingMs, 30000);
});

test("a pontuação máxima documentada corresponde aos componentes do jogo", () => {
  assert.equal(math.SCORE.maximum, 1400);
  assert.equal(math.SCORE.missionBase * 3 + math.SCORE.challenge * 5, 1400);
});
