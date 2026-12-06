/**
 * Mantém o estado completo da investigação: missão atual, desafio, pontuação,
 * erros, dicas e histórico. Não acessa o DOM; recebe missões, contextos e a
 * fonte de aleatoriedade para continuar testável fora do navegador.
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

    /** Devolve a missão ou o caso do desafio que está em exibição. */
    function currentProblem() {
      return isChallenge() ? state.challenges[state.challenge] : missions[state.mission];
    }

    /** Zera só o que pertence ao caso atual, preservando o placar da partida. */
    function resetCase() {
      state.hintCount = 0;
      state.errors = 0;
      state.resolved = false;
    }

    /** Inicia uma partida nova e descarta qualquer progresso anterior. */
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

    /** Libera a próxima dica e devolve o total revelado, ou null se não houver avanço. */
    function revealHint() {
      if (!state.active || state.finished || state.resolved) return null;
      const problem = currentProblem();
      if (state.hintCount >= problem.hints.length) return null;
      state.hintCount++;
      return state.hintCount;
    }

    /**
     * Registra uma verificação válida de missão.
     * Erros reduzem o valor do caso; o acerto soma os pontos e guarda o tempo.
     */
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

    /**
     * Registra a única tentativa válida de um caso do desafio.
     * A questão é encerrada mesmo quando a resposta está errada.
     */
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

    /**
     * Encerra o caso por tempo esgotado.
     * Conta como tentativa para a precisão, mas não soma pontos.
     */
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

    /**
     * Avança para a próxima missão e gera os cinco desafios ao terminar a
     * terceira; no último caso, marca a partida como concluída.
     */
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

    /** Encerra a partida e devolve uma cópia do estado para o relatório. */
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
