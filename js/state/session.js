/**
 * Estado de uma investigação: missões, desafio, pontuação e transições.
 * Não acessa o DOM; recebe dados e aleatoriedade para permanecer testável.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("../core/math.js"), require("../core/challenge.js"));
  } else {
    root.SD = root.SD || {};
    root.SD.session = factory(root.SD.math, root.SD.challenge);
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (math, challenge) {
  "use strict";

  const TOTAL_CHALLENGES = 5;

  function createSession({ missions, contexts = [], rng = Math.random }) {
    const state = {
      active: false,
      finished: false,
      stage: "mission",
      mission: 0,
      challenge: 0,
      challenges: [],
      score: 0,
      attempts: 0,
      hits: 0,
      completedMissions: [],
      completedChallenges: [],
      hintCount: 0,
      errors: 0,
      resolved: false,
    };

    const isChallenge = () => state.stage === "challenge";

    function currentProblem() {
      return isChallenge() ? state.challenges[state.challenge] : missions[state.mission];
    }

    function resetCase() {
      state.hintCount = 0;
      state.errors = 0;
      state.resolved = false;
    }

    function begin() {
      Object.assign(state, {
        active: true,
        finished: false,
        stage: "mission",
        mission: 0,
        challenge: 0,
        challenges: [],
        score: 0,
        attempts: 0,
        hits: 0,
        completedMissions: [],
        completedChallenges: [],
      });
      resetCase();
    }

    /** Libera a próxima dica e devolve o novo total revelado, ou null. */
    function revealHint() {
      if (!state.active || state.finished || state.resolved) return null;
      const problem = currentProblem();
      if (state.hintCount >= problem.hints.length) return null;
      state.hintCount++;
      return state.hintCount;
    }

    /** Registra uma verificação de missão; o app decide quando chamar. */
    function recordMissionAttempt(diagnosis, elapsedMs) {
      if (state.stage !== "mission" || state.resolved || !diagnosis.valid) return null;
      state.attempts++;
      if (!diagnosis.correct) {
        state.errors++;
        return { correct: false };
      }

      state.hits++;
      const points = math.missionPoints(state.errors, state.hintCount);
      state.score += points;
      state.resolved = true;
      state.completedMissions.push({
        title: currentProblem().title,
        points,
        time: elapsedMs,
        errors: state.errors,
        hints: state.hintCount,
      });
      return { correct: true, points };
    }

    /** Registra a tentativa válida do desafio final. */
    function recordChallengeAttempt(diagnosis) {
      if (!isChallenge() || state.resolved || !diagnosis.valid) return null;
      const problem = currentProblem();
      state.attempts++;
      if (diagnosis.correct) {
        state.hits++;
        state.score += math.SCORE.challenge;
      }
      state.resolved = true;
      state.completedChallenges.push({
        correct: diagnosis.correct,
        timedOut: false,
        title: problem.title,
        setCount: problem.count,
      });
      return { correct: diagnosis.correct };
    }

    /** Encerra o caso atual por tempo esgotado. */
    function recordChallengeTimeout() {
      if (!isChallenge() || state.resolved) return null;
      const problem = currentProblem();
      state.attempts++;
      state.resolved = true;
      state.completedChallenges.push({
        correct: false,
        timedOut: true,
        title: problem.title,
        setCount: problem.count,
      });
      return { correct: false, timedOut: true };
    }

    /** Avança para a próxima missão, o desafio ou o resultado final. */
    function advance() {
      if (!state.resolved) return { done: false };
      if (isChallenge()) {
        if (state.challenge === TOTAL_CHALLENGES - 1) {
          state.finished = true;
          return { done: true };
        }
        state.challenge++;
      } else if (state.mission === missions.length - 1) {
        state.stage = "challenge";
        state.challenges = challenge.makeChallengeSet(rng, contexts);
        state.challenge = 0;
      } else {
        state.mission++;
      }
      resetCase();
      return { done: false };
    }

    function finish() {
      state.finished = true;
      return buildSummaryData();
    }

    function buildSummaryData() {
      return { ...state };
    }

    return {
      state,
      isChallenge,
      currentProblem,
      begin,
      revealHint,
      recordMissionAttempt,
      recordChallengeAttempt,
      recordChallengeTimeout,
      advance,
      finish,
    };
  }

  return { createSession, TOTAL_CHALLENGES };
});
